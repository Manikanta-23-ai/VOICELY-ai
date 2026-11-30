(function () {
  "use strict";

  const languageSelect = document.getElementById("languageSelect");
  const startRecordBtn = document.getElementById("startRecordBtn");
  const stopRecordBtn = document.getElementById("stopRecordBtn");
  const micBtnLabel = document.getElementById("micBtnLabel");
  const voiceBox = document.getElementById("voiceBox");
  const voiceStatus = document.getElementById("voiceStatus");
  const speechSupportNotice = document.getElementById("speechSupportNotice");

  const complaintForm = document.getElementById("complaintForm");
  const descriptionInput = document.getElementById("descriptionInput");
  const clearTextBtn = document.getElementById("clearTextBtn");
  const categorySelect = document.getElementById("categorySelect");
  const severitySelect = document.getElementById("severitySelect");
  const locationInput = document.getElementById("locationInput");
  const landmarkInput = document.getElementById("landmarkInput");

  const photoInput = document.getElementById("photoInput");
  const photoPreviewContainer = document.getElementById("photoPreviewContainer");
  const photoPreviewImg = document.getElementById("photoPreviewImg");
  const photoFileName = document.getElementById("photoFileName");
  const removePhotoBtn = document.getElementById("removePhotoBtn");

  const readAloudBtn = document.getElementById("readAloudBtn");
  const voiceConfirmBtn = document.getElementById("voiceConfirmBtn");
  const confirmCheckbox = document.getElementById("confirmCheckbox");
  const formFeedback = document.getElementById("formFeedback");
  const submitBtn = document.getElementById("submitBtn");

  const apiHealthBadge = document.getElementById("apiHealthBadge");
  const apiHealthText = document.getElementById("apiHealthText");
  const refreshHistoryBtn = document.getElementById("refreshHistoryBtn");
  const historyStats = document.getElementById("historyStats");
  const complaintsList = document.getElementById("complaintsList");

  const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let isRecording = false;
  let activeMode = "dictation"; // "dictation" | "confirmation"

  function showFeedback(message, type) {
    formFeedback.textContent = message;
    formFeedback.className = `feedback-banner ${type}`;
  }

  function clearFeedback() {
    formFeedback.textContent = "";
    formFeedback.className = "feedback-banner hidden";
  }

  // Check backend health
  async function checkBackendHealth() {
    try {
      const response = await fetch("/api/health");
      if (!response.ok) throw new Error("Health endpoint returned error");
      const data = await response.json();
      apiHealthBadge.classList.remove("offline");
      apiHealthBadge.classList.add("online");
      apiHealthText.textContent = data.status === "ok" ? "SQLite Backend Online" : "Backend Ready";
    } catch (err) {
      apiHealthBadge.classList.remove("online");
      apiHealthBadge.classList.add("offline");
      apiHealthText.textContent = "Backend Offline";
    }
  }

  // Initialize Speech Recognition if supported
  function initSpeechRecognition() {
    if (!SpeechRecognitionAPI) {
      startRecordBtn.disabled = true;
      stopRecordBtn.disabled = true;
      voiceConfirmBtn.disabled = true;
      voiceStatus.textContent = "Microphone speech-to-text is not supported in this browser.";
      speechSupportNotice.textContent =
        "Fallback active: Please type your complaint directly in the description box below. (Tip: Chrome or Edge on desktop/Android supports Web Speech API.)";
      return;
    }

    recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = function () {
      isRecording = true;
      voiceBox.classList.add("listening");
      startRecordBtn.disabled = true;
      stopRecordBtn.disabled = false;
      if (activeMode === "confirmation") {
        micBtnLabel.textContent = "Listening for 'Yes'...";
        voiceStatus.textContent = "Say 'Yes' or 'Confirm' to check the confirmation box...";
      } else {
        micBtnLabel.textContent = "Listening...";
        voiceStatus.textContent = `Listening in ${languageSelect.value}... Speak clearly into your microphone.`;
      }
    };

    recognition.onresult = function (event) {
      let finalTranscript = "";
      let interimTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += piece;
        } else {
          interimTranscript += piece;
        }
      }

      if (activeMode === "confirmation") {
        const spoken = (finalTranscript || interimTranscript).trim().toLowerCase();
        voiceStatus.textContent = `Heard: "${spoken}"`;
        const affirmativeWords = ["yes", "confirm", "save", "okay", "ok", "అవును", "हाँ", "ஆம்", "ಹೌದು", "അതെ", "হ্যাঁ"];
        if (affirmativeWords.some((word) => spoken.includes(word))) {
          confirmCheckbox.checked = true;
          voiceStatus.textContent = "Voice confirmation received! Checkbox marked.";
          stopRecording();
        }
        return;
      }

      if (finalTranscript) {
        const existing = descriptionInput.value.trim();
        descriptionInput.value = existing ? `${existing} ${finalTranscript.trim()}` : finalTranscript.trim();
      }
      if (interimTranscript) {
        voiceStatus.textContent = `Hearing: ${interimTranscript}`;
      }
    };

    recognition.onerror = function (event) {
      let msg = `Microphone error: ${event.error}.`;
      if (event.error === "not-allowed") {
        msg = "Microphone permission was denied. Please allow microphone access in browser settings or type your complaint below.";
      } else if (event.error === "no-speech") {
        msg = "No speech detected. Try speaking closer to your microphone or type manually.";
      } else if (event.error === "network") {
        msg = "Browser speech recognition service unavailable. You can type your complaint directly in the text box.";
      }
      voiceStatus.textContent = msg;
      resetRecordingUI();
    };

    recognition.onend = function () {
      resetRecordingUI();
      if (activeMode === "dictation") {
        voiceStatus.textContent = "Recording stopped. You can edit the text below before saving.";
      }
      activeMode = "dictation";
    };
  }

  function resetRecordingUI() {
    isRecording = false;
    voiceBox.classList.remove("listening");
    if (SpeechRecognitionAPI) {
      startRecordBtn.disabled = false;
    }
    stopRecordBtn.disabled = true;
    micBtnLabel.textContent = "Start Speaking";
  }

  function startRecording(mode) {
    if (!recognition) return;
    if (isRecording) {
      recognition.stop();
      return;
    }
    clearFeedback();
    activeMode = mode || "dictation";
    recognition.lang = languageSelect.value;
    try {
      recognition.start();
    } catch (err) {
      voiceStatus.textContent = "Unable to start microphone right now. Please try again or type manually.";
    }
  }

  function stopRecording() {
    if (recognition && isRecording) {
      recognition.stop();
    }
  }

  startRecordBtn.addEventListener("click", function () {
    startRecording("dictation");
  });

  stopRecordBtn.addEventListener("click", function () {
    stopRecording();
  });

  voiceConfirmBtn.addEventListener("click", function () {
    startRecording("confirmation");
  });

  clearTextBtn.addEventListener("click", function () {
    descriptionInput.value = "";
    descriptionInput.focus();
  });

  // Read complaint aloud using Speech Synthesis API
  readAloudBtn.addEventListener("click", function () {
    const desc = descriptionInput.value.trim();
    const loc = locationInput.value.trim();
    if (!desc) {
      showFeedback("Enter or dictate a complaint description first so it can be read aloud.", "error");
      return;
    }
    if (!("speechSynthesis" in window)) {
      showFeedback("Text-to-speech is not supported in this browser.", "error");
      return;
    }

    window.speechSynthesis.cancel();
    const summaryText = loc
      ? `Complaint summary: ${desc}. Location: ${loc}.`
      : `Complaint summary: ${desc}.`;

    const utterance = new SpeechSynthesisUtterance(summaryText);
    utterance.lang = languageSelect.value;
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
    voiceStatus.textContent = "Reading complaint aloud...";
  });

  // Optional local image preview
  photoInput.addEventListener("change", function () {
    const file = photoInput.files && photoInput.files[0];
    if (!file) {
      photoPreviewContainer.classList.add("hidden");
      return;
    }
    if (!file.type.startsWith("image/")) {
      showFeedback("Please select a valid image file.", "error");
      photoInput.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = function (e) {
      photoPreviewImg.src = e.target.result;
      photoFileName.textContent = `${file.name} (Preview only — stored locally in browser)`;
      photoPreviewContainer.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
  });

  removePhotoBtn.addEventListener("click", function () {
    photoInput.value = "";
    photoPreviewImg.removeAttribute("src");
    photoPreviewContainer.classList.add("hidden");
  });

  // Submit complaint to FastAPI backend
  complaintForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearFeedback();

    const description = descriptionInput.value.trim();
    const location = locationInput.value.trim();
    const landmark = landmarkInput.value.trim();
    const category = categorySelect.value;
    const severity = severitySelect.value;
    const language = languageSelect.value;

    if (description.length < 5) {
      showFeedback("Please provide at least 5 characters describing the civic problem.", "error");
      descriptionInput.focus();
      return;
    }
    if (location.length < 2) {
      showFeedback("Please enter the street, ward, or area location.", "error");
      locationInput.focus();
      return;
    }
    if (!confirmCheckbox.checked) {
      showFeedback("Please confirm before saving your complaint locally.", "error");
      confirmCheckbox.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Saving locally...";

    try {
      const response = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          category,
          language,
          location,
          landmark,
          severity,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        const detail = Array.isArray(data.detail)
          ? data.detail.map((d) => d.msg).join("; ")
          : data.detail || "Failed to save complaint.";
        throw new Error(detail);
      }

      showFeedback(
        `Complaint #${data.id} saved locally under "${data.category}". Status: ${data.status}.`,
        "success"
      );

      complaintForm.reset();
      photoPreviewContainer.classList.add("hidden");
      await loadComplaints();
    } catch (err) {
      showFeedback(err.message || "Error communicating with local server.", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Save Complaint Locally";
    }
  });

  // Safe DOM rendering for complaint cards
  function renderComplaints(complaints) {
    complaintsList.innerHTML = "";

    if (!complaints || complaints.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No complaints saved yet. Record or type a civic issue to create the first local entry.";
      complaintsList.appendChild(empty);
      return;
    }

    complaints.forEach((item) => {
      const card = document.createElement("article");
      card.className = "complaint-item";

      const top = document.createElement("div");
      top.className = "complaint-top";

      const idSpan = document.createElement("span");
      idSpan.className = "complaint-id";
      idSpan.textContent = `ID #${item.id} • ${item.severity} Severity`;

      const statusSpan = document.createElement("span");
      statusSpan.className = "badge-local";
      statusSpan.textContent = item.status;

      top.appendChild(idSpan);
      top.appendChild(statusSpan);

      const catDiv = document.createElement("div");
      catDiv.className = "complaint-cat";
      catDiv.textContent = item.category;

      const descDiv = document.createElement("div");
      descDiv.className = "complaint-desc";
      descDiv.textContent = item.description;

      const metaDiv = document.createElement("div");
      metaDiv.className = "complaint-meta";

      const locSpan = document.createElement("span");
      locSpan.textContent = item.landmark
        ? `📍 ${item.location} (Near ${item.landmark})`
        : `📍 ${item.location}`;

      const langSpan = document.createElement("span");
      langSpan.textContent = `🌐 ${item.language}`;

      const timeSpan = document.createElement("span");
      timeSpan.textContent = `🕒 ${item.created_at}`;

      metaDiv.appendChild(locSpan);
      metaDiv.appendChild(langSpan);
      metaDiv.appendChild(timeSpan);

      card.appendChild(top);
      card.appendChild(catDiv);
      card.appendChild(descDiv);
      card.appendChild(metaDiv);

      complaintsList.appendChild(card);
    });
  }

  async function loadComplaints() {
    try {
      const response = await fetch("/api/complaints");
      if (!response.ok) throw new Error("Unable to fetch complaint history.");
      const data = await response.json();
      historyStats.textContent = `${data.count} record(s) stored in local SQLite database.`;
      renderComplaints(data.complaints);
    } catch (err) {
      historyStats.textContent = "Could not load complaint history from server.";
    }
  }

  refreshHistoryBtn.addEventListener("click", loadComplaints);

  // Boot
  initSpeechRecognition();
  checkBackendHealth();
  loadComplaints();
})();
