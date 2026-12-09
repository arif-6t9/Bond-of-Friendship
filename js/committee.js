const committeeMembers = [];

const committeeContainer = document.getElementById(
    "committeeContainer"
);

function renderCommittee() {

    if (!committeeMembers.length) {

        committeeContainer.innerHTML = `
            <div class="committee-empty">

                <div class="empty-icon">👥</div>

                <h3>Committee Information Coming Soon</h3>

                <p>
                    The official executive committee information
                    will be published here after confirmation.
                </p>

            </div>
        `;

        return;
    }

}

renderCommittee();

document.getElementById("year").textContent =
    new Date().getFullYear();