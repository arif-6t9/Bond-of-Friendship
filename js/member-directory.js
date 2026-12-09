import {
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { onAuthStateChanged } from
"https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { auth, db } from "./firebase.js";


const memberGrid = document.getElementById("memberGrid");
const depositHistory = document.getElementById("depositHistory");
const searchInput = document.getElementById("memberSearch");

const totalMembersEl = document.getElementById("totalMembers");
const totalFundEl = document.getElementById("totalFund");
const activeDepositorsEl = document.getElementById("activeDepositors");
const emptyMessage = document.getElementById("emptyMessage");
const pageMessage = document.getElementById("pageMessage");


let members = [];
let deposits = [];


function money(amount) {
    return "৳ " + Number(amount || 0).toLocaleString("en-IN");
}


function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


function getDate(data) {
    const value = data.createdAt || data.date || data.submittedAt;

    if (value?.toDate) {
        return value.toDate();
    }

    if (value) {
        const date = new Date(value);
        if (!Number.isNaN(date.getTime())) return date;
    }

    return null;
}


function formatDate(data) {
    const date = getDate(data);

    return date
        ? date.toLocaleDateString("en-GB")
        : "—";
}


function getMemberName(member) {
    return member.fullName || member.name || "Member";
}


function renderStats() {
    const totalFund = deposits.reduce(
        (sum, item) => sum + Number(item.amount || 0),
        0
    );

    const depositors = new Set(
        deposits.map(item => item.memberId)
    ).size;

    totalMembersEl.textContent = members.length;
    totalFundEl.textContent = money(totalFund);
    activeDepositorsEl.textContent = depositors;
}


function renderMembers(search = "") {

    const filtered = members.filter(member => {

        const name = getMemberName(member).toLowerCase();
        const id = String(member.memberId || member.id).toLowerCase();

        return name.includes(search.toLowerCase()) ||
               id.includes(search.toLowerCase());

    });

    if (!filtered.length) {
        memberGrid.innerHTML = "";
        emptyMessage.hidden = false;
        return;
    }

    emptyMessage.hidden = true;

    memberGrid.innerHTML = filtered.map(member => {

        const memberId = member.memberId || member.id;

        const memberDeposits = deposits.filter(
            item => item.memberId === memberId
        );

        const balance = memberDeposits.reduce(
            (sum, item) => sum + Number(item.amount || 0),
            0
        );

        const photo = member.photoURL || member.photo || "";

        return `
            <article class="member-card">

                <div class="member-top">

                    <img
                        class="member-avatar"
                        src="${escapeHTML(photo || 'assets/images/default-avatar.png')}"
                        alt="Member Photo"
                        onerror="this.style.display='none'"
                    >

                    <div class="member-info">
                        <h3>${escapeHTML(getMemberName(member))}</h3>
                        <p>ID: ${escapeHTML(memberId)}</p>
                    </div>

                </div>

                <div class="member-fund">
                    <span>Total Approved Deposit</span>
                    <strong>${money(balance)}</strong>
                </div>

                <a
                    class="view-profile"
                    href="member-profile.html?id=${encodeURIComponent(memberId)}"
                >
                    View Member Profile →
                </a>

            </article>
        `;

    }).join("");
}


function renderDeposits() {

    if (!deposits.length) {
        depositHistory.innerHTML = `
            <tr>
                <td colspan="4" class="loading-state">
                    এখনো কোনো অনুমোদিত জমার তথ্য নেই।
                </td>
            </tr>
        `;
        return;
    }

    const sorted = [...deposits].sort((a, b) => {
        return (getDate(b)?.getTime() || 0) -
               (getDate(a)?.getTime() || 0);
    });

    depositHistory.innerHTML = sorted.slice(0, 20).map(item => {

        const member = members.find(
            m => (m.memberId || m.id) === item.memberId
        );

        return `
            <tr>
                <td>${escapeHTML(item.memberId || "—")}</td>
                <td>${escapeHTML(member ? getMemberName(member) : "Member")}</td>
                <td class="amount">${money(item.amount)}</td>
                <td>${formatDate(item)}</td>
            </tr>
        `;

    }).join("");
}


async function loadDirectory() {

    try {

        memberGrid.innerHTML = `
            <div class="loading-state">Loading members...</div>
        `;

        const [memberSnapshot, depositSnapshot] = await Promise.all([

            getDocs(collection(db, "publicMembers")),
            getDocs(collection(db, "deposits"))

        ]);

        members = memberSnapshot.docs.map(document => ({
            id: document.id,
            ...document.data()
        }));

        // Only approved deposit records are counted.
        deposits = depositSnapshot.docs
            .map(document => ({
                id: document.id,
                ...document.data()
            }))
            .filter(item => item.status === "approved");

        renderStats();
        renderMembers();
        renderDeposits();

    } catch (error) {

        console.error(error);

        memberGrid.innerHTML = "";

        pageMessage.textContent =
            "তথ্য লোড করা যায়নি। Login ও Firebase Rules পরীক্ষা করুন।";

        depositHistory.innerHTML = `
            <tr>
                <td colspan="4">তথ্য পাওয়া যায়নি।</td>
            </tr>
        `;
    }
}


searchInput.addEventListener("input", event => {
    renderMembers(event.target.value.trim());
});


onAuthStateChanged(auth, user => {

    if (!user || !user.emailVerified) {
        window.location.href = "member-login.html";
        return;
    }

    loadDirectory();

});