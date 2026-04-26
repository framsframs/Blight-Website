const express = require("express");
const app = express();
const path = require("path");
const port = 3000;
const { writeFile } = require("fs").promises;
const { readFile } = require("fs").promises;
const { mkdir } = require("fs").promises;

require("dotenv").config();

const { guildLevel } = require("./utils/helpers");
const { getLevelForExp } = require("./utils/helpers");

const validPages = ["/members", "/home", "/pageTwo", "/pageThree"];

async function parseResponses(response) {
  if (response.ok) return await response.json();

  let message = "API Error";
  switch (response.status) {
    case 404:
      message = "404 not found";
      break;
    case 429:
      message = "Rate limit exceeded";
      break;
    case 500:
      message = "Server error";
      break;
  }
  throw new Error(message);
}

async function getPlayerStats(identifier) {
  if (identifier.length !== 36 && identifier.length !== 32) {
    identifier = await getUUID(identifier);
  }
  const url = `https://api.hypixel.net/v2/player?uuid=${identifier}`;
  const response = await fetch(url, {
    headers: {
      "API-Key": process.env.API_KEY_TEMP,
    },
  });
  const data = await parseResponses(response);
  return data;
}
async function getGuildStats(name) {
  const url = `https://api.hypixel.net/v2/guild?name=${name}`;
  const response = await fetch(url, {
    headers: {
      "API-Key": process.env.API_KEY_TEMP,
    },
  });
  const data = await parseResponses(response);
  return data;
}
async function getUUID(username) {
  const response = await fetch(
    `https://api.mojang.com/users/profiles/minecraft/${username}`,
  );
  const data = await parseResponses(response);
  return data["id"];
}

async function getUsername(UUID) {
  const response = await fetch(
    `https://sessionserver.mojang.com/session/minecraft/profile/${UUID}`,
  );
  const data = await parseResponses(response);
  return data["name"];
}

// UPDATES THE MEMBER LIST IN ./data/members.json
async function updateMemberList(guild) {
  const response = await fetch(
    `https://api.hypixel.net/v2/guild?name=${guild}`,
    {
      headers: {
        "API-Key": process.env.API_KEY_TEMP,
      },
    },
  );
  let data;
  data = await parseResponses(response);

  const membersRaw = data.guild.members;
  const members = {
    "Guild Master": {},
    Demonical: {},
    Warden: {},
    Guardian: {},
    MVP: {},
    Aerial: {},
  };
  for (let i = 0; i < membersRaw.length; i++) {
    let hypixelData;
    try {
      hypixelData = await getPlayerStats(membersRaw[i].uuid);
    } catch (err) {
      console.error("Error: ", err);
      return;
    }

    const weeklyGexp = Object.values(membersRaw[i].expHistory).reduce(
      (accumulator, current) => accumulator + current,
      0,
    );
    const bedwars = hypixelData.player.stats.Bedwars;
    const duels = hypixelData.player.stats.Duels;
    const networkLevel =
      Math.round(
        (Math.sqrt(2 * hypixelData.player.networkExp + 30625) / 50 - 2.5) * 100,
      ) / 100;
    const date = new Date(membersRaw[i].joined);
    const dateJoined = date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    members[membersRaw[i].rank][hypixelData.player.displayname] = {
      displayName: hypixelData.player.displayname,
      uuid: membersRaw[i].uuid,
      guildRank: membersRaw[i].rank,
      weeklyGexp: weeklyGexp,
      quests: membersRaw[i].questParticipation ?? 0,
      expHistory: membersRaw[i].expHistory,
      dateJoined: dateJoined,
      networkLevel: networkLevel,
      rankData: {
        rank: hypixelData.player.newPackageRank ?? "NONE",
        rankPlusColor: hypixelData.player.rankPlusColor ?? "NONE",
        monthlyPackageRank: hypixelData.player.monthlyPackageRank ?? "NONE",
        monthlyRankColor: hypixelData.player.monthlyRankColor ?? "NONE",
      },
      starsBedwars: getLevelForExp(bedwars.Experience),
      winsBedwars: bedwars.wins_bedwars,
      finalKillsBedwars: bedwars.final_kills_bedwars,
      bedsBrokenBedwars: bedwars.beds_broken_bedwars,
      lossesBedwars: bedwars.losses_bedwars,
      finalDeathsBedwars: bedwars.final_deaths_bedwars,
      bedsLostBedwars: bedwars.beds_lost_bedwars,
      winsDuels: duels.wins,
      lossesDuels: duels.losses,
    };

    console.log(`Member ${hypixelData.player.displayname} updated.`);
  }

  try {
    const string = JSON.stringify(members, null, 4);
    await mkdir("./data/", { recursive: true });
    await writeFile("./data/members.json", string, "utf8");
    console.log("Member list updated");
  } catch (err) {
    console.error("Member list update failed", err);
  }
}

app.get("/api/stats/:guildName", async (request, response) => {
  try {
    const data = await getGuildStats(request.params["guildName"]);
    return response.json({
      data: {
        members: Object.keys(data["guild"]["members"]).length,
        tag: data["guild"]["tag"],
        level: guildLevel(data["guild"]["exp"]),
        guildName: data["guild"]["name"],
      },
    });
  } catch (error) {
    console.error("API Error", error.message);
    return response.status(500).json({ error: "Failed to fetch guild stats" });
  }
});

app.get("/test", async (request, response) => {
  try {
    await updateMemberList("Blight");
    response.send("Member list update successful");
  } catch (err) {
    console.error("Error", err);
    response.status(500).send("Member list update unsuccessful");
  }
});

app.get("/api/members", async (request, response) => {
  try {
    const string = await readFile("./data/members.json", "utf8");
    const members = JSON.parse(string);
    console.log("Member list retrieved");
    response.json(members);
  } catch (err) {
    console.error("Member list retrieval error", err);
    response.status(500).send("Member list retrieval error");
  }
});

// Redirect empty path to the main page
app.get("/", (request, response) => {
  console.log("Redirected user to home");
  response.redirect(301, "/home");
});

// Redirect nav buttons to index.html
app.get(validPages, (req, res) => {
  res.sendFile(path.resolve(__dirname, "public", "index.html"));
});

app.use(express.static("public"));

// SERVER START
app.listen(port, () => {
  console.log(`http://localhost:${port}`);
  console.log(`API Key used = ${process.env.API_KEY_TEMP}`);
});
