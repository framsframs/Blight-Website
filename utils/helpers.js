function guildLevel(experience) {
  const THRESHOLDS = [
    100_000, 150_000, 250_000, 500_000, 750_000, 1_000_000, 1_250_000,
    1_500_000, 2_000_000, 2_500_000,
  ];

  let level = 0;

  // Levels 1-10
  for (const req of THRESHOLDS) {
    if (experience >= req) {
      experience -= req;
      level++;
    } else {
      return level + experience / req;
    }
  }
  // Levels 10-14
  while (level < 14) {
    let req = 2_500_000;
    if (experience >= req) {
      experience -= req;
      level++;
    } else {
      return level + experience / req;
    }
  }

  // Levels 14+
  return Math.round((level + experience / 3_000_000) * 100) / 100;
}

const EASY_LEVELS = 4;
const EASY_LEVELS_XP = 7000;
const XP_PER_PRESTIGE = 96 * 5000 + EASY_LEVELS_XP;
const LEVELS_PER_PRESTIGE = 100;
const HIGHEST_PRESTIGE = 10;

function getExpForLevel(level) {
  if (level == 0) return 0;

  var respectedLevel = getLevelRespectingPrestige(level);
  if (respectedLevel > EASY_LEVELS) {
    return 5000;
  }

  switch (respectedLevel) {
    case 1:
      return 500;
    case 2:
      return 1000;
    case 3:
      return 2000;
    case 4:
      return 3500;
  }
  return 5000;
}

function getLevelRespectingPrestige(level) {
  if (level > HIGHEST_PRESTIGE * LEVELS_PER_PRESTIGE) {
    return level - HIGHEST_PRESTIGE * LEVELS_PER_PRESTIGE;
  } else {
    return level % LEVELS_PER_PRESTIGE;
  }
}

function getLevelForExp(exp) {
  var prestiges = Math.floor(exp / XP_PER_PRESTIGE);
  var level = prestiges * LEVELS_PER_PRESTIGE;
  var expWithoutPrestiges = exp - prestiges * XP_PER_PRESTIGE;

  for (let i = 1; i <= EASY_LEVELS; ++i) {
    var expForEasyLevel = getExpForLevel(i);
    if (expWithoutPrestiges < expForEasyLevel) {
      break;
    }
    level++;
    expWithoutPrestiges -= expForEasyLevel;
  }
  //returns players bedwars level, remove the Math.floor if you want the exact bedwars level returned
  return level + Math.floor(expWithoutPrestiges / 5000);
}
module.exports = { guildLevel };
module.exports = { getLevelForExp };
