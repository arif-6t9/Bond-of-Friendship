const contactForm = document.getElementById("contactForm");

const formStatus = document.getElementById("formStatus");


contactForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = document.getElementById("name").value.trim();

    const email = document.getElementById("email").value.trim();

    const subject = document.getElementById("subject").value.trim();

    const message = document.getElementById("message").value.trim();


    if (!name || !email || !subject || !message) {

        showStatus("Please complete all fields.", "error");

        return;

    }


    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {

        showStatus("Please enter a valid email address.", "error");

        return;

    }


    // No message is sent or stored at this stage.

    showStatus(
        "Your form is ready. Message delivery will be available after backend integration.",
        "success"
    );

});


function showStatus(message, type) {

    formStatus.textContent = message;

    formStatus.className = type;

}


document.getElementById("year").textContent =
    new Date().getFullYear();