# Big Data Management and Analytics

**Vidit Garg · BDA 07 · Section K · Individual assignments**

|Folder|Question|Evidence|
|---|---|---|
|[Assignment 1](assignment1/README.md)|Which library loans require reminders and how does circulation vary by subject?|[MongoDB script](assignment1/run.js) · [Results](assignment1/results.txt)|
|[Assignment 2](assignment2/README.md)|Where should a bakery reduce waste and monitor sellouts?|[MongoDB script](assignment2/run.js) · [Results](assignment2/results.txt)|

Both datasets are synthetic and independently generated. Each folder includes its own source, data dictionary, validation evidence, interpretation and limitations.

## Run both assignments

With a local MongoDB server running and mongosh available, open a terminal in this repository and run

```sh
mongosh --quiet --file run_all.js
```

Expect A1 PASS and A2 PASS. The scripts create VG_CampusLibrary_A1 and VG_Bakery_A2 and verify stored records. No manual import, account credentials or external download is required. To run one assignment in MongoDB Compass, use its embedded shell and paste the full contents of that folder's run.js.

Tested with MongoDB 7.0.14 and mongosh 2.5.6.

AI disclosure — ChatGPT assisted with synthetic datasets, scripts, testing, interpretation and documentation.

## Raw data and screenshots

|Assignment|Source files|MongoDB Shell evidence|
|---|---|---|
|Library|[121 loan rows](assignment1/raw.csv) · [JSON](assignment1/raw.json) · [10 books](assignment1/books.csv)|[13 screenshots](Screenshots/Assignment1/README.md)|
|Bakery|[360 product-days](assignment2/raw.csv) · [JSON](assignment2/raw.json)|[7 screenshots](Screenshots/Assignment2/README.md)|
