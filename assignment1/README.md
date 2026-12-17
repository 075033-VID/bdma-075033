# Campus library circulation

**Vidit Garg · BDA 07 · Section K · Assignment 1**

The librarian needs a list of overdue books and a subject-level view of borrowing. On 13 June 2026, **three loans were open and all three were due that day**. No overdue reminders were warranted. Earlier in the term, 49 books had been returned late.

## Reproduce the analysis

From this folder run `mongosh --quiet --file run.js` against a running local MongoDB server. Alternatively paste the complete [script](run.js) into a connected Compass shell. It generates the raw records, checks them, cleans them, creates VG_CampusLibrary_A1.books and VG_CampusLibrary_A1.loans, inserts the clean records and runs Q1–Q4. It compares stored records with the expected rows and stops if existing data differs. A successful run ends with **A1 PASS**. Compare with [captured results](results.txt).

## Scope and source

This is an original synthetic dataset prepared for coursework and available for reproduction. No actual library or student records were used. One loan represents a single checkout of one physical book by one reader, including its subsequent return if observed. Dates span 1 January through 13 June 2026, inclusive.

The generator cycles through ten copies in twelve fortnightly rounds. The checkout day is offset by zero to two days within each round. A modular sequence rotates through 37 fictitious reader codes and assigns a stable programme to each. Every book is due seven calendar days after checkout. Simulated durations range from two to twelve days. A return beyond the snapshot becomes null. Seven records are then deliberately modified and one repeated to illustrate cleaning.

[Raw loans](raw.json) are for inspection because a duplicate key would prevent direct insertion. [Clean loans](loans.json) and the [catalogue](books.json) use MongoDB Extended JSON.

## Relationships and examples

|Entity|Key and relationship|Design choice|
|---|---|---|
|Book copy|books._id links to many loans.bookId values over time|Reference the catalogue so one title and subject can serve multiple loans. A copy cannot be on two loans at once.|
|Loan|loans._id identifies one event|Issue, due and return dates belong together and are queried together.|
|Reader|reader.code repeats across loans|Embed a small snapshot of the code and programme at checkout. This preserves historical context without joining to a personal profile. A separate reader registry would be useful if contact details were required.|

```json
{"_id":"B101","title":"Financial Accounting","subject":"Finance"}
{"_id":"L1001","bookId":"B101","reader":{"code":"R101","course":"BDA"},"issued":{"$date":"2026-01-01T00:00:00Z"},"due":{"$date":"2026-01-08T00:00:00Z"},"returned":{"$date":"2026-01-03T00:00:00Z"}}
```

R101 borrowed Financial Accounting on 1 January and returned it five days before the deadline.

## Data dictionary

All keys are required. Only returned permits a null value. Dates are stored at midnight UTC and measured in calendar days.

|Field|BSON type|Meaning and allowed values|
|---|---|---|
|books._id|string|Unique physical copy B101–B110|
|books.title|string|Nonempty book name from the ten-title catalogue|
|books.subject|string|Finance, Analytics, Marketing or Operations|
|loans._id|string|Unique checkout ID L1001–L1120 before exclusions|
|bookId|string|Existing books._id|
|reader|document|Programme snapshot containing code and course|
|reader.code|string|Synthetic borrower R101–R137|
|reader.course|string|Programme BDA, PGDM or IB|
|issued|date|Checkout within the study window|
|due|date|Exactly seven days after issue|
|returned|date or null|From issue through snapshot, or null if still on loan|

## Cleaning and audit evidence

The audit runs in mongosh before insertion and is repeated on the clean array. The composite event check also looks for two checkouts of the same copy on the same date.

|Check|Before|Decision|After|
|---|---:|---|---:|
|Duplicate event or ID|1|Keep the first L1008 and discard its exact copy|0|
|Programme variant|1|Trim spaces and uppercase the BDA label on L1001|0|
|Issue date type or validity|2|Convert L1002 from ISO text. Exclude L1007 because 30 February cannot round-trip to the same date|0|
|Due date mismatch|1|Recalculate L1003 from the fixed seven-day policy|0|
|Unknown book|1|Exclude L1004 because B999 is absent from the catalogue|0|
|Missing borrower code|1|Exclude L1005 instead of guessing the reader|0|
|Return before issue|1|Exclude L1006 because its true return day is unknown|0|
|Malformed loan IDs|0|Retain valid IDs|0|

121 raw rows − 1 exact duplicate − 4 unusable rows = **116 valid loans**. Three corrected records remain in the data. All ten catalogue entries passed the key, title and subject checks. The clean histories have no overlapping loans. Twelve-day loans were retained as plausible late returns. The three null return dates represent active loans and are valid.

## Query interpretation

|Query|How it works|Result|
|---|---|---|
|Q1|countDocuments counts all loans and null returns. $expr compares actual return with due date for completed loans.|64 on time + 49 late + 3 open = 116. Of 113 completed loans, 43.36% were late.|
|Q2|Filter for null returns with due strictly before 13 June, project book and due date, sort oldest first.|The empty array is correct. L1114, L1117 and L1120 were due on 13 June and could still be returned that day.|
|Q3|Filter on embedded reader.course, project code, book and date, sort newest first with ID tie-break and limit to three.|L1111, L1119 and L1112 are the latest BDA checkouts.|
|Q4|$lookup joins the book ID to the catalogue. $unwind opens the match. $group counts loans and $addToSet keeps unique readers per subject. $project counts that set before sorting.|Analytics and Finance each have 35 loans from 26 readers. Marketing has 23 from 18 and Operations 23 from 19. The join preserves 35 + 35 + 23 + 23 = 116 loans.|

The same reader can appear under several subjects. Subject totals reflect the number of copies and the fixed rotation. These data cannot establish student preferences or support a real acquisition budget.

AI disclosure — ChatGPT assisted with dataset design, generation, validation, MongoDB commands, test execution and documentation.

## Raw data and terminal screenshots

[Original JSON](raw.json) · [Raw CSV](raw.csv) · [Book catalogue CSV](books.csv) · [All screenshots](../Screenshots/Assignment1/README.md) · [Terminal walkthrough](walkthrough.js)

The CSV contains all 121 source rows in their original order. Use Extended JSON to preserve date types. The CSV is for spreadsheet viewing.

The screenshots capture the local MongoDB Shell run in an xterm.js terminal. The walkthrough prints each code block before execution, adds diagnostic counts and uses compact array output. Run `mongosh --quiet --file walkthrough.js` from this directory to replay the steps. It clears the terminal between blocks. See [results.txt](results.txt) for the full output of [run.js](run.js).
