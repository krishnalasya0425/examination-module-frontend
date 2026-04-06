


const API_BASE_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/tests`;

// Generic request helper
async function apiRequest(url, method = "GET", body = null) {
    const token = localStorage.getItem("token");
    const options = { method, headers: {} };

    // Add Authorization header if token exists
    if (token) {
        options.headers["Authorization"] = `Bearer ${token}`;
    }

    if (body) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    const res = await fetch(url, options);
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return res.json();
}

const testAPI = {
    // =======================
    // TESTS CRUD
    // =======================
    getAllTests(id = null, role = null) {
        let url = `${API_BASE_URL}`;

        if (role === "Student" || role === "User") {
            url += `/assigned?id=${id}`;
        }
        else if (id) {
            url += `?id=${id}`;
        }

        return apiRequest(url, "GET");
    },

    getTestInfo(Id) {
        return apiRequest(`${API_BASE_URL}/${Id}`);
    },

    getDownloadPdf(Id) {
        return apiRequest(`${API_BASE_URL}/download/${Id}`);
    },

    getTestScoreInfo(Id) {
        return apiRequest(`${API_BASE_URL}/score/${Id}`);
    },

    updateTest(testId, testName) {
        return apiRequest(`${API_BASE_URL}/${testId}`, "PUT", { testName });
    },

    deleteTest(testId) {
        return apiRequest(`${API_BASE_URL}/${testId}`, "DELETE");
    },

    // Create a new test
    async addTest(title, ID, classId, individualStudentId = null, requestId = null) {

        try {
            const response = await fetch(`${API_BASE_URL}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title,
                    ID,
                    classId,
                    individualStudentId,
                    requestId
                })
            });
            if (!response.ok) throw new Error('Failed to create test');
            return await response.json();
        } catch (error) {
            console.error('Error creating test:', error);
            throw error;
        }
    },

    // =======================
    // QUESTIONS
    // =======================
    async getQuestionsByTestId(testId) {
        try {
            const response = await fetch(`${API_BASE_URL}/${testId}/questions`);
            if (!response.ok) throw new Error('Failed to fetch questions');
            return await response.json();
        } catch (error) {
            console.error('Error fetching questions:', error);
            throw error;
        }
    },

    async addQuestions(testId, payload) {
        try {
            const res = await fetch(`${API_BASE_URL}/questions`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    testId,
                    questions: payload
                })
            });

            if (!res.ok) throw new Error('Failed to add questions');
            return await res.json();
        } catch (error) {
            console.error('Error adding questions:', error);
            throw error;
        }
    },

    // =======================
    // ANSWERS
    // =======================
    async getTestAnswers(testId) {
        try {
            const response = await fetch(`${API_BASE_URL}/${testId}/answers`);
            if (!response.ok) throw new Error('Failed to fetch answers');
            return await response.json();
        } catch (error) {
            console.error('Error fetching answers:', error);
            throw error;
        }
    },

    // =======================
    // TEST SETS (New)
    // =======================
    async generateSetsFromPdf(testId, formData) {
        try {
            // Note: We use the base URL + /test-sets route, but API_BASE_URL points to /tests.
            // We need to construct the URL correctly or use absolute path if simpler.
            // Based on list_dir, testSetRoutes are mounted at /test-sets (server.js line 74)
            // So URL should be: API_ROOT/test-sets/generate-from-pdf/:testId

            const API_ROOT = API_BASE_URL.replace('/tests', '');
            const url = `${API_ROOT}/test-sets/generate-from-pdf/${testId}`;



            const res = await fetch(url, {
                method: "POST",
                // Do NOT set Content-Type header when sending FormData, 
                // browser sets it automatically with boundary
                body: formData
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.message || 'Failed to upload sets');
            }
            return await res.json();
        } catch (error) {
            console.error('Error generating sets:', error);
            throw error;
        }
    },

    /**
     * Generate test sets from a single question bank PDF
     * Questions are randomly distributed across sets
     */
    async generateSetsFromQuestionBank(testId, formData) {
        try {
            const API_ROOT = API_BASE_URL.replace('/tests', '');
            const url = `${API_ROOT}/test-sets/generate-from-question-bank/${testId}`;

            const res = await fetch(url, {
                method: "POST",
                body: formData
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.message || 'Failed to create sets from question bank');
            }
            return await res.json();
        } catch (error) {
            console.error('Error generating sets from question bank:', error);
            throw error;
        }
    },

    /**
     * Generate AI-powered MCQs from the PDFs uploaded to a class.
     * Calls POST /mcq/generate/:classId on the Node.js backend,
     * which proxies the request to the Python FastAPI MCQ Generator.
     *
     * @param {number|string} classId - The class ID
     * @param {object} options - Generation options
     * @returns {Promise<{success, questions, total_generated, pdfs_used}>}
     */
    async generateAIMCQs(classId, options = {}) {
        const {
            num_questions = 6,
            num_mcq = 3,
            num_tf_true = 1,
            num_tf_false = 1,
            num_fitb = 1,
            language = 'english',
            difficulty = 'medium',
        } = options;

        const API_ROOT = API_BASE_URL.replace('/tests', '');
        const token = localStorage.getItem('token');

        const res = await fetch(`${API_ROOT}/mcq/generate/${classId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
                num_questions,
                num_mcq,
                num_tf_true,
                num_tf_false,
                num_fitb,
                language,
                difficulty,
            }),
            // Note: LLM generation is slow — no client-side timeout
        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || `MCQ generation failed (${res.status})`);
        }

        return data; // { success, class_id, total_generated, questions, pdfs_used, ... }
    },

    /**
     * Create test sets from AI-generated questions (no PDF required).
     * Sends structured question objects directly to the backend.
     */
    async generateSetsFromAI(testId, payload) {
        try {
            const API_ROOT = API_BASE_URL.replace('/tests', '');
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_ROOT}/test-sets/generate-from-ai/${testId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
                },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to create AI test sets');
            return data;
        } catch (error) {
            console.error('Error generating AI sets:', error);
            throw error;
        }
    },

    async generateFromDocument(file, config = {}) {
        const API_ROOT = API_BASE_URL.replace('/tests', '');
        const token = localStorage.getItem('token');
        const types = (config.question_types || ['mcq', 'fill_in_the_blank', 'true_false']);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('difficulty', config.difficulty || 'medium');
        formData.append('number_of_sets', String(config.number_of_sets ?? 1));
        formData.append('questions_per_set', String(config.questions_per_set ?? 10));
        formData.append('topic_focus', config.topic_focus || '');
        // Multipart: send array as JSON string — backend parses it
        formData.append('question_types', JSON.stringify(types));
        const res = await fetch(`${API_ROOT}/document-qa/generate`, {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: formData
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || `Document AI generation failed (${res.status})`);
        return data;
    },

    async getClassDocs(classId) {
        const API_ROOT = API_BASE_URL.replace('/tests', '');
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_ROOT}/document-qa/class-docs/${classId}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch class documents');
        return data.docs || [];
    },

    async generateFromClassDocs(classId, config = {}) {
        const API_ROOT = API_BASE_URL.replace('/tests', '');
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_ROOT}/document-qa/generate-from-class/${classId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
                difficulty: config.difficulty || 'medium',
                number_of_sets: config.number_of_sets ?? 1,
                questions_per_set: config.questions_per_set ?? 10,
                question_types: config.question_types || ['mcq', 'fill_in_the_blank', 'true_false'],
                topic_focus: config.topic_focus || '',
            }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || `Class AI generation failed (${res.status})`);
        return data;
    },

    /**
     * Create test sets directly from AI pre-divided sets.
     * Takes the sets[] array returned by the AI and creates one DB test_set per set.
     * @param {number} testId
     * @param {{ sets, examType, passThreshold, classId }} payload
     */
    async createFromAISets(testId, payload) {
        const API_ROOT = API_BASE_URL.replace('/tests', '');
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_ROOT}/test-sets/create-from-ai-sets/${testId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || `Create AI sets failed (${res.status})`);
        return data;
    },
};

export default testAPI;