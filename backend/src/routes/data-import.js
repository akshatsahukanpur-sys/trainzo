const express = require('express');
const fs = require('fs');
const path = require('path');
const { Station, TrainSchedule, TrainRouteStation } = require('../models');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/status', async (req, res) => {
  const stations = await Station.countDocuments();
  const trains = await TrainSchedule.countDocuments();
  const routeStations = await TrainRouteStation.countDocuments();
  res.json({ stations, trains, routeStations });
});

router.post('/import', requireAuth, async (req, res) => {
  const source = req.body?.source || 'datameet';
  const dir = process.env.DATAMEET_DATA_DIR || 'C:/Users/Akshat sahu/AppData/Local/Temp/opencode/datameet';

  try {
    const { importDatameet, importGovInTimeTable } = require('../../scripts/import-railways-data');

    if (source === 'gov-in' || source === 'datagov') {
      const govInFile = path.join(dir, 'isl_wise_train_detail_03082015_v1.csv');
      if (!fs.existsSync(govInFile)) {
        return res.status(400).json({
          error: 'data.gov.in CSV not found',
          message: 'Download from https://www.kaggle.com/datasets/harsh16/indian-railways-time-table-for-trains-available and place isl_wise_train_detail_03082015_v1.csv in ' + dir,
        });
      }
      await importGovInTimeTable();
    } else {
      const files = ['stations.json', 'trains.json', 'schedules.json'].map((f) => path.join(dir, f));
      if (!files.every((f) => fs.existsSync(f))) {
        return res.status(400).json({
          error: 'datameet files not found',
          message: 'Download from https://github.com/datameet/railways (stations.json, trains.json, schedules.json) into ' + dir,
        });
      }
      await importDatameet();
    }

    const stations = await Station.countDocuments();
    const trains = await TrainSchedule.countDocuments();
    res.json({ ok: true, source, stations, trains });
  } catch (err) {
    console.error('Import error:', err);
    res.status(500).json({ error: 'Import failed', message: err.message });
  }
});

module.exports = router;
