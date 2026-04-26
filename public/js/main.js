const UI = {
  main: document.getElementById("main-content"),
  membersList: {
    demonical: `<h3 class=members-list-title>Demonicals</h3>`,
    warden: `<h3 class=members-list-title>Wardens</h3>`,
    guardian: `<h3 class=members-list-title>Guardians</h3>`,
    mvp: `<h3 class=members-list-title>MVPs</h3>`,
    aerial: `<h3 class=members-list-title>Aerials</h3>`,
  },
};

let membersListData = {
  demonical: [],
  warden: [],
  guardian: [],
  mvp: [],
  aerial: [],
};

const toggleButton = document.getElementById("menu-toggle");
const navLinks = document.querySelector(".nav-links");
toggleButton.addEventListener("click", () => {
  navLinks.classList.toggle("active");
  toggleButton.classList.toggle("active");
});

window.addEventListener("popstate", renderPage);
window.addEventListener("load", renderPage);

async function renderPage() {
  const path = window.location.pathname;
  const pathRaw = path.replace(/\//g, "");
  UI.main.innerHTML = "";
  document
    .querySelectorAll(".nav-link")
    .forEach((btn) => btn.classList.remove("active-nav"));
  document.getElementById(pathRaw).classList.add("active-nav");
  document.title = "Blight";

  if (path == "/members") {
    await updateMembersList();
    loadMembersPage();
    document.title = "Blight Members";
  }

  console.log(`Switched to ${pathRaw}`);
}

async function showPage(pageType) {
  history.pushState({ page: 1 }, "", `/${pageType.toLowerCase()}`);

  await renderPage();
}

function createPlayerCard(data) {
  const name = data.displayName;
  const uuid = data.uuid;
  const guildRank = data.guildRank;
  const weeklyGexp = data.weeklyGexp.toLocaleString();
  const quests = data.quests.toLocaleString();
  const dateJoined = data.dateJoined;
  const stars = data.starsBedwars;
  const finalKills = data.finalKillsBedwars;
  const finalDeaths = data.finalDeathsBedwars;
  const FKDR = Math.round((finalKills / finalDeaths) * 100) / 100;
  const index = Math.round(FKDR ** 2 * stars * 100) / 100;
  const rankPlusColor = data.rankData.rankPlusColor;
  let rank = "";
  let rankColor = "";
  if (data.rankData.monthlyPackageRank == "SUPERSTAR") {
    rank = "MVP_PLUS_PLUS";
    rankColor = `MVP_PLUS_PLUS_${data.rankData.monthlyRankColor}`;
  } else {
    rank = data.rankData.rank;
    rankColor = rank;
  }
  const rankText = {
    NONE: name,
    VIP: `[VIP] ${name}`,
    VIP_PLUS: `[VIP<span class="ORANGE">+</span>] ${name}`,
    MVP: `[MVP] ${name}`,
    MVP_PLUS: `[MVP<span class="${rankPlusColor}">+</span>] ${name}`,
    MVP_PLUS_PLUS: `[MVP<span class="${rankPlusColor}">++</span>] ${name}`,
  };

  const PLAYER_CARD = `<article class="player-card">
        <figure class="name-skin">
          <img
            class="player-skin"
            src="https://mc-heads.net/avatar/${uuid}/64"
            loading=""lazy
            alt="Player Skin"
          />
          <figcaption>
            <p class="${rankColor}">
            ${rankText[rank]}
            </p>
            <p class="guild-rank">${guildRank}</p>
          </figcaption>
        </figure>
          <div>
            <div class="stats-title">
              <p>WEEKLY GXP <span class="stat-number">${weeklyGexp}</span></p>
              <p>JOINED  <span class="stat-number">${dateJoined}</span></p>
              <p>GUILD QUESTS <span class="stat-number">${quests}</span></p>
            </div>
            <div class="stats-title">
              <p>INDEX <span class="stat-number">${index.toLocaleString()}</span></p>
              <p>STARS <span class="stat-number">${stars.toLocaleString()}</span></p>
              <p>FINALS <span class="stat-number">${finalKills.toLocaleString()}</span></p>
            </div>
          </div>
          </div>
      </article>`;
  console.log(`Created player card of ${name}`);
  return PLAYER_CARD;
}

async function updateMembersList() {
  membersListData = {
    demonical: [],
    warden: [],
    guardian: [],
    mvp: [],
    aerial: [],
  };
  let members;
  try {
    members = await getMemberList();
  } catch (err) {
    console.error("Failed to retrieve members list", err);
  }

  const guildMaster = Object.values(members["Guild Master"])[0];
  membersListData.demonical.push(createPlayerCard(guildMaster));
  const { "Guild Master": GM, ...createCards } = members;

  Object.entries(createCards).forEach(([rank, objectMembers]) => {
    rank = rank.toLowerCase();
    Object.entries(objectMembers).forEach(([user, data]) => {
      const card = createPlayerCard(data);
      membersListData[rank].push(card);
    });
  });
}

function loadMembersPage() {
  const titles = Object.entries(UI.membersList);
  titles.forEach(([key, string]) => {
    UI.main.innerHTML += string;
    UI.main.innerHTML += `<div id="${key}" class="card-container"></div>`;
  });
  Object.entries(membersListData).forEach(([rank, members]) => {
    document.getElementById(rank).innerHTML = members.join("");
  });
}

async function fetchStats(guild) {
  const response = await fetch(`/api/stats/${guild}`);
  const data = await response.json();
  return data;
}

async function getMemberList() {
  const data = await (await fetch("/api/members")).json();
  return data;
}

async function updateStats() {
  const data = await fetchStats("Blight");
  const items = Object.entries(data["data"]);
  items.forEach(([key, value]) => {
    try {
      document.getElementById(key).innerText = value;
    } catch (error) {
      console.error(error + "Failed to fetch stats");
    }
  });
}

async function createMemberList() {
  const data = await (await fetch("/api/members")).json();
}
console.log("SCRIPT LOADED");
window.showPage = showPage;
