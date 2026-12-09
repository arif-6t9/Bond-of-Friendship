const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

menuToggle.addEventListener("click", () => {
    navigation.classList.toggle("show");
});

document.querySelectorAll(".nav a").forEach(link => {
    link.addEventListener("click", () => {
        navigation.classList.remove("show");
    });
});

document.getElementById("year").textContent =
    new Date().getFullYear();