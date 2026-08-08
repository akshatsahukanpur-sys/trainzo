const fs = require('fs');
const path = require('path');
const { TrainSchedule } = require('./models');

let seeding = false;
let seeded = false;

async function ensureData() {
  if (seeded) return;
  if (seeding) {
    while (seeding) await new Promise((r) => setTimeout(r, 100));
    return;
  }

  seeding = true;
  try {
    const count = await TrainSchedule.countDocuments();
    if (count > 0) {
      seeded = true;
      return;
    }

    const dir = process.env.DATAMEET_DATA_DIR || 'C:/Users/Akshat sahu/AppData/Local/Temp/opencode/datameet';
    const govInFile = path.join(dir, 'isl_wise_train_detail_03082015_v1.csv');
    const importRailwaysData = require('../scripts/import-railways-data');

    if (fs.existsSync(govInFile)) {
      console.log('Empty database — importing data.gov.in Railways Time Table dataset…');
      await importRailwaysData.importGovInTimeTable();
      seeded = true;
      return;
    }

    const files = ['stations.json', 'trains.json', 'schedules.json'].map((f) => path.join(dir, f));
    if (files.every((f) => fs.existsSync(f))) {
      console.log('Empty database — importing datameet/railways dataset from ' + dir);
      await importRailwaysData.importDatameet();
      seeded = true;
      return;
    }

    console.log('Empty database and no dataset files found — seeding small demo dataset.');
    await require('./seed').seedIfEmpty();
    seeded = true;
  } catch (err) {
    console.error('Data load error:', err.message);
    seeding = false;
    throw err;
  } finally {
    if (!seeded) seeding = false;
  }
}

module.exports = { ensureData };
