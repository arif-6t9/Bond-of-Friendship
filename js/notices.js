// Notice data will be connected with Firebase later.
// No fake notices are added.

const notices = [];

const noticeContainer = document.getElementById("noticeContainer");

const noticeSearch = document.getElementById("noticeSearch");

const categoryFilter = document.getElementById("categoryFilter");

const noticeCount = document.getElementById("noticeCount");


function renderNotices() {

    const searchText = noticeSearch.value.toLowerCase().trim();

    const selectedCategory = categoryFilter.value;

    const filteredNotices = notices.filter(notice => {

        const matchesSearch =
            notice.title.toLowerCase().includes(searchText) ||
            notice.description.toLowerCase().includes(searchText);

        const matchesCategory =
            selectedCategory === "all" ||
            notice.category === selectedCategory;

        return matchesSearch && matchesCategory;

    });

    noticeCount.textContent = notices.length;

    if (filteredNotices.length === 0) {

        noticeContainer.innerHTML = `
            <div class="notice-empty">

                <div class="empty-icon">📢</div>

                <h3>
                    ${notices.length === 0
                        ? "No Notices Published Yet"
                        : "No Matching Notices Found"}
                </h3>

                <p>
                    ${notices.length === 0
                        ? "Official announcements will appear here when published."
                        : "Try searching with another keyword or category."}
                </p>

            </div>
        `;

        return;
    }

    noticeContainer.innerHTML = filteredNotices.map(notice => `

        <article class="notice-card">

            <div class="notice-top">

                <span class="notice-category">
                    ${escapeHTML(notice.category)}
                </span>

                <span class="notice-date">
                    ${escapeHTML(notice.date)}
                </span>

            </div>

            <h3>${escapeHTML(notice.title)}</h3>

            <p>${escapeHTML(notice.description)}</p>

        </article>

    `).join("");

}


function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

}


noticeSearch.addEventListener("input", renderNotices);

categoryFilter.addEventListener("change", renderNotices);

document.getElementById("year").textContent =
    new Date().getFullYear();


renderNotices();