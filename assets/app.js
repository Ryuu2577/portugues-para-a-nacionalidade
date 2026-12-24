const feedback = document.getElementById("feedback");
const answerButtons = [...document.querySelectorAll(".answer")];
const resetButton = document.getElementById("reset");

answerButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const chosen = button.dataset.answer;
    const correct = chosen === "Lisboa";
    answerButtons.forEach((item) => {
      item.disabled = true;
      if (item.dataset.answer === "Lisboa") item.classList.add("correct");
    });
    if (!correct) button.classList.add("incorrect");
    feedback.className = `feedback ${correct ? "good" : "bad"}`;
    feedback.textContent = correct
      ? "Correto! Lisboa é a capital de Portugal."
      : "Não está correto. A resposta certa é Lisboa, a capital de Portugal.";
    resetButton.hidden = false;
  });
});

resetButton.addEventListener("click", () => {
  answerButtons.forEach((button) => {
    button.disabled = false;
    button.classList.remove("correct", "incorrect");
  });
  feedback.className = "feedback";
  feedback.textContent = "Seleciona uma resposta para receberes a correção.";
  resetButton.hidden = true;
});

document.querySelectorAll(".topic-card").forEach((card) => {
  card.addEventListener("click", () => {
    document.getElementById("teste").scrollIntoView({ behavior: "smooth" });
    feedback.textContent = "Esta área está em preparação. Por agora, experimenta a pergunta de demonstração.";
  });
});

document.getElementById("year").textContent = new Date().getFullYear();