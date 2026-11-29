
/* =========================================
   GRAMMARHUB - TOPIC SYSTEM
   Developed by AirOne Developer
   Yatharth Ukey
========================================= */

const topics = [
    "Parts of Speech",
    "Nouns",
    "Pronouns",
    "Adjectives",
    "Determiners",
    "Clauses",
    "Simple Tenses",
    "Continuous Tenses",
    "Perfect and Perfect Continuous Tenses",
    "Sequence of Tenses",
    "Modals",
    "Non-finite Verbs",
    "Phrasal Verbs",
    "Active and Passive Voice",
    "Adverbs",
    "Prepositions",
    "Conjunctions",
    "Structure of Sentences",
    "Types of Sentences",
    "Combining of Sentences",
    "Direct and Indirect Speech",
    "Question Tags",
    "Punctuation"
];

const topicDescriptions = {
    "Parts of Speech": "Understand the different categories of words.",
    "Nouns": "Learn types, forms and uses of nouns.",
    "Pronouns": "Practise different types of pronouns.",
    "Adjectives": "Learn describing words and their degrees.",
    "Determiners": "Understand articles, quantifiers and demonstratives.",
    "Clauses": "Explore independent and dependent clauses.",
    "Simple Tenses": "Master simple present, past and future.",
    "Continuous Tenses": "Practise continuous tense forms.",
    "Perfect and Perfect Continuous Tenses": "Understand perfect and perfect continuous forms.",
    "Sequence of Tenses": "Learn how tenses work together.",
    "Modals": "Practise can, could, may, might and more.",
    "Non-finite Verbs": "Explore infinitives, gerunds and participles.",
    "Phrasal Verbs": "Learn common phrasal verbs and meanings.",
    "Active and Passive Voice": "Transform sentences between active and passive voice.",
    "Adverbs": "Understand types and uses of adverbs.",
    "Prepositions": "Practise prepositions of time, place and direction.",
    "Conjunctions": "Connect words, phrases and clauses.",
    "Structure of Sentences": "Understand sentence structures.",
    "Types of Sentences": "Identify different kinds of sentences.",
    "Combining of Sentences": "Learn to combine sentences correctly.",
    "Direct and Indirect Speech": "Practise reported speech.",
    "Question Tags": "Master question tags and their rules.",
    "Punctuation": "Improve punctuation and sentence clarity."
};

const topicGrid = document.getElementById("topicGrid");

function displayTopics() {

    if (!topicGrid) {
        console.error("ERROR: topicGrid element was not found.");
        return;
    }

    topicGrid.innerHTML = "";

    topics.forEach((topic, index) => {

        const card = document.createElement("div");
        card.className = "topic-card";

        const heading = document.createElement("h3");
        heading.textContent = `${String(index + 1).padStart(2, "0")}. ${topic}`;

        const description = document.createElement("p");
        description.textContent = topicDescriptions[topic] || "Revise and practise this grammar topic.";

        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Revise & Practise →";

        button.addEventListener("click", () => {
            openTopic(topic);
        });

        card.addEventListener("click", (event) => {
            if (event.target !== button) {
                openTopic(topic);
            }
        });

        card.appendChild(heading);
        card.appendChild(description);
        card.appendChild(button);

        topicGrid.appendChild(card);
    });

    console.log("GrammarHub: All 23 topics displayed successfully.");
}

function openTopic(topic) {
    window.location.href =
        `practice.html?topic=${encodeURIComponent(topic)}`;
}

const teacherButton = document.getElementById("teacherButton");

if (teacherButton) {
    teacherButton.addEventListener("click", () => {
        alert("Teacher tools and Word document question-paper uploads are coming soon!");
    });
}

displayTopics();



/* =========================================
   GRAMMARHUB TEACHER WORD UPLOAD
   AI ANSWER REVIEW + QUIZ LAUNCH
========================================= */

const wordFileInput = document.getElementById("wordFileInput");

if (wordFileInput) {
    wordFileInput.addEventListener("change", async function () {
        const file = this.files[0];

        if (!file) return;

        const status = document.getElementById("uploadStatus");
        const fileName = document.getElementById("selectedFileName");
        const output = document.getElementById("extractedQuestions");

        fileName.textContent = file.name;
        output.innerHTML = "";

        if (!file.name.toLowerCase().endsWith(".docx")) {
            status.textContent = "Please upload a Word .docx file.";
            status.style.color = "#dc2626";
            return;
        }

        status.textContent = "Reading your question paper...";
        status.style.color = "#2563eb";

        try {
            if (typeof mammoth === "undefined") {
                throw new Error("Word reader library did not load. Check index.html.");
            }

            const arrayBuffer = await file.arrayBuffer();

            const result = await mammoth.extractRawText({
                arrayBuffer: arrayBuffer
            });

            const questions = parseWordQuestions(result.value);

            if (questions.length === 0) {
                status.textContent =
                    "No questions found. Check the Word document format.";
                status.style.color = "#dc2626";
                return;
            }

            status.textContent =
                "Extracted " + questions.length +
                " questions. AI is identifying correct answers...";

            status.style.color = "#2563eb";

            const allAnswers = [];

            for (let start = 0; start < questions.length; start += 25) {
                const batch = questions.slice(start, start + 25);

                const response = await fetch("/api/identify-answers", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        questions: batch
                    })
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || "AI analysis failed.");
                }

                if (!Array.isArray(data.answers)) {
                    throw new Error("Invalid answer data received from AI.");
                }

                allAnswers.push(...data.answers);
            }

            questions.forEach((question, index) => {
                question.aiAnswer = allAnswers[index] || {};
                question.correctIndex =
                    Number.isInteger(question.aiAnswer.correctIndex) &&
                    question.aiAnswer.correctIndex >= 0 &&
                    question.aiAnswer.correctIndex <= 3
                        ? question.aiAnswer.correctIndex
                        : -1;
            });

            status.textContent =
                "AI analysed " + questions.length +
                " questions. Teacher review is required before launching.";

            status.style.color = "#15803d";

            renderTeacherReview(questions, output);

        } catch (error) {
            console.error("GrammarHub upload error:", error);

            status.textContent = error.message;
            status.style.color = "#dc2626";
        }
    });
}


/* =========================================
   PARSE WORD DOCUMENT
========================================= */

function parseWordQuestions(text) {
    const lines = text
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean);

    const questions = [];
    let currentQuestion = null;

    lines.forEach(line => {
        const questionMatch = line.match(
            /^(?:Q(?:uestion)?\s*)?\d+[\).:-]\s*(.+)$/i
        );

        const optionMatch = line.match(
            /^([A-D])[\).:-]\s*(.+)$/i
        );

        if (questionMatch) {
            if (currentQuestion && currentQuestion.options.length === 4) {
                questions.push(currentQuestion);
            }

            currentQuestion = {
                question: questionMatch[1].trim(),
                options: []
            };

        } else if (optionMatch && currentQuestion) {
            currentQuestion.options.push(optionMatch[2].trim());
        }
    });

    if (currentQuestion && currentQuestion.options.length === 4) {
        questions.push(currentQuestion);
    }

    return questions;
}


/* =========================================
   TEACHER ANSWER REVIEW
========================================= */

function renderTeacherReview(questions, output) {
    output.innerHTML = "";

    questions.forEach((question, index) => {
        const card = document.createElement("div");
        card.className = "extracted-question";

        const heading = document.createElement("h4");
        heading.textContent =
            "Q" + (index + 1) + ". " + question.question;

        card.appendChild(heading);

        const instruction = document.createElement("p");
        instruction.className = "teacher-review-instruction";
        instruction.textContent =
            "Select the correct answer. You can change the AI selection.";

        card.appendChild(instruction);

        question.options.forEach((option, optionIndex) => {
            const label = document.createElement("label");
            label.className = "teacher-answer-option";

            const radio = document.createElement("input");
            radio.type = "radio";
            radio.name = "teacher-answer-" + index;
            radio.value = optionIndex;

            if (question.correctIndex === optionIndex) {
                radio.checked = true;
            }

            radio.addEventListener("change", function () {
                question.correctIndex = optionIndex;
                card.querySelectorAll(".teacher-answer-option").forEach(item => {
                    item.classList.remove("teacher-answer-selected");
                });
                label.classList.add("teacher-answer-selected");
                updateTeacherReviewStatus(questions);
            });

            const optionText = document.createElement("span");
            optionText.textContent =
                String.fromCharCode(65 + optionIndex) + ". " + option;

            label.appendChild(radio);
            label.appendChild(optionText);

            if (question.correctIndex === optionIndex) {
                label.classList.add("teacher-answer-selected");
            }

            card.appendChild(label);
        });

        const explanation = document.createElement("p");
        explanation.className = "ai-explanation";

        const aiAnswer = question.aiAnswer || {};

        if (question.correctIndex >= 0) {
            explanation.textContent =
                "AI suggestion: " +
                String.fromCharCode(65 + question.correctIndex) +
                " | Confidence: " +
                (aiAnswer.confidence || "Unknown") +
                " | " +
                (aiAnswer.explanation || "Please verify the selected answer.");
        } else {
            explanation.textContent =
                "⚠ AI could not determine a reliable answer. Please select the correct option manually.";
        }

        card.appendChild(explanation);
        output.appendChild(card);
    });

    const launchArea = document.createElement("div");
    launchArea.className = "teacher-launch-area";

    const reviewStatus = document.createElement("p");
    reviewStatus.id = "teacherReviewStatus";

    const launchButton = document.createElement("button");
    launchButton.type = "button";
    launchButton.className = "upload-button teacher-launch-button";
    launchButton.textContent = "Start Quiz in New Tab →";

    launchButton.addEventListener("click", function () {
        const unanswered = questions.filter(
            question =>
                !Number.isInteger(question.correctIndex) ||
                question.correctIndex < 0 ||
                question.correctIndex > 3
        );

        if (unanswered.length > 0) {
            alert(
                "Please select a correct answer for all " +
                unanswered.length +
                " unanswered question(s) before starting the quiz."
            );
            return;
        }

        const quizId =
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
                ? crypto.randomUUID()
                : "quiz-" + Date.now() + "-" +
                  Math.random().toString(36).slice(2);

        const quizData = {
            title: "Teacher Quiz",
            questions: questions.map(question => ({
                q: question.question,
                o: question.options,
                a: question.correctIndex,
                d: "Teacher Quiz",
                e: question.aiAnswer?.explanation ||
                   "Answer reviewed by the teacher."
            }))
        };

        try {
            localStorage.setItem(
                "grammarhub_teacher_quiz_" + quizId,
                JSON.stringify(quizData)
            );

            const quizUrl =
                "practice.html?teacherQuiz=1&quizId=" +
                encodeURIComponent(quizId);

            const newTab = window.open(quizUrl, "_blank");

            if (!newTab) {
                status.textContent =
                    "Quiz saved, but the browser blocked the new tab. Allow pop-ups and click Start Quiz again.";
                status.style.color = "#dc2626";
                return;
            }

            status.textContent =
                "Quiz opened successfully in a new tab.";

            status.style.color = "#15803d";

        } catch (error) {
            console.error("Teacher quiz launch error:", error);

            alert(
                "Unable to save the quiz in this browser. " +
                "Please check your browser storage settings."
            );
        }
    });

    launchArea.appendChild(reviewStatus);
    launchArea.appendChild(launchButton);
    output.appendChild(launchArea);

    updateTeacherReviewStatus(questions);
}


/* =========================================
   REVIEW STATUS
========================================= */

function updateTeacherReviewStatus(questions) {
    const status = document.getElementById("teacherReviewStatus");

    if (!status) return;

    const remaining = questions.filter(
        question =>
            !Number.isInteger(question.correctIndex) ||
            question.correctIndex < 0 ||
            question.correctIndex > 3
    ).length;

    if (remaining === 0) {
        status.textContent =
            "✓ All " + questions.length +
            " questions have a selected correct answer. Ready to launch!";
        status.style.color = "#15803d";
    } else {
        status.textContent =
            remaining + " question(s) still need a correct answer.";
        status.style.color = "#dc2626";
    }
}
