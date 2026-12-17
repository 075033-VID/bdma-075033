# Assignment 2 · Bakery production decisions

**Vidit Garg · BDA 07 · Section K**

The simulated bakery should test a smaller brownie batch and monitor weekend masala bun availability. These decisions use different measures. One measures the cost of leftovers. The other measures how often production sells through.

## Run and source

Start local MongoDB and run `mongosh --quiet --file run.js` from this folder, or paste the complete script into the local Compass shell. It generates and audits the rows, inserts them in VG_Bakery_A2.batches, verifies storage, counts masala bun days, runs P1 and P2, then checks totals. Expect **A2 PASS**. An identical collection can be reused. Conflicting data stops execution. [Captured results](results.txt) include both audits and all ranked groups.

[Source data](raw.json) is an original synthetic simulation created for coursework and available for reproduction. No third-party or confidential records are involved. The generator is independent of Assignment 1. One document represents one product on one business day at a single bakery from **1 July through 28 September 2026**, inclusive. Four products × 90 days yield 360 records. Each date has four rows and each product has 90 rows. Product and date together identify a row. Unit cost is recorded on that row so the cost calculation needs no join.

The seeded generator starts at 71. It varies production by −3 to +3 units and assumed demand by −10 to +10 around the following inputs. Saturday and Sunday receive a fixed demand increment. Sales equal the smaller of supply and simulated demand. All unsold units are discarded at closing.

|Product|Base units made|Base demand|Weekend increment|Unit cost in INR|
|---|---:|---:|---:|---:|
|Milk bread|70|65|1|24|
|Masala bun|60|59|12|12|
|Brownie|45|35|6|30|
|Croissant|35|31|4|42|

### Fields and validation

Every field is required and non-null. Zero sold or discarded is meaningful.

|Field|Type|Rule|
|---|---|---|
|_id|string|Unique YYYY-MM-DD plus underscore and product index 0–3 in table order|
|day|BSON date|UTC midnight within the study period|
|product|string|One of the four names above|
|made|integer|Units baked, base production ±3|
|sold|integer|Units sold from 0 through made|
|waste|integer|Discarded units equal made minus sold|
|cost|integer|Positive INR per unit matching the product table|

Both the generated and stored versions had 360 rows. Each audit found zero duplicates, missing values, invalid dates, product or price mismatches, non-integer measures, range failures, balance errors or malformed keys. No records were changed or removed. The raw file also represents the clean data. The script compares all stored rows against the input. The 100% sellout result was retained after checking all 26 weekend observations. This is plausible given the simulated weekend demand increment.

## P1 · Which product should the production manager review for waste savings?

Use every product-day in the stated period. Filter dates first, group by product, multiply each day's waste by its unit cost before summing, then sort by total cost. Equal 90-day coverage makes absolute INR comparable. This measures discarded production cost, excluding potential profit and fixed overhead.

|Product|Made|Sold|Discarded|Cost of waste in INR|
|---|---:|---:|---:|---:|
|Brownie|4,071|3,240|831|24,930|
|Croissant|3,113|2,705|408|17,136|
|Milk bread|6,303|5,788|515|12,360|
|Masala bun|5,387|5,214|173|2,076|
|Total|18,874|16,947|1,927|56,502|

Brownies account for 831 × ₹30 = **₹24,930**, or 44.12% of discarded cost. Croissants cost more to discard than milk bread despite fewer wasted units. Test reducing weekday brownie production by three units for two weeks. Only 3 of 64 weekdays sold out, and three units is within the simulated variation. Compare discarded cost, sellouts and sales against comparable weekdays before adopting a permanent change.

## P2 · Where should the store manager monitor availability first?

Use the same period and all product-days. After filtering, classify Saturday and Sunday using UTC day numbers 7 and 1. Flag sold = made, then group by product and day type. Divide sellout days by all observed days in that group and multiply by 100. Require 20 days before ranking so one day changes a rate by at most five percentage points. This practical floor still leaves sampling uncertainty. All eight groups qualify. Sort by the rounded rate.

|Product|Weekend sellouts / days|Rate|Weekday sellouts / days|Rate|
|---|---:|---:|---:|---:|
|Masala bun|26/26|100%|36/64|56.25%|
|Croissant|17/26|65.38%|18/64|28.12%|
|Milk bread|11/26|42.31%|16/64|25%|
|Brownie|7/26|26.92%|3/64|4.69%|

Weekend masala buns lead by 43.75 percentage points over their weekday rate. For the next two weekends, log the last sale time and unfilled requests. Trial a small extra batch only if demand continues after sellout. Selling the last bun at closing could mean supply was exactly right.

### Cross-checks and limits

The script independently sums source rows. Production reconciles as 16,947 sold + 1,927 discarded = 18,874 made. Using (made − sold) × cost gives the same ₹56,502. P2 covers 4 × (26 + 64) = 360 observations, with 134 sellouts matching the zero-waste count. The separate masala bun count is 90.

Demand patterns were built into this simulation. There are no observed unmet orders, selling prices, promotions, carryovers or timestamps. These figures illustrate how to prioritise a trial and cannot establish real customer behaviour, causation or profit gains.

AI disclosure — ChatGPT assisted with the simulation, problem framing, MongoDB pipelines, execution, checks and written interpretation.

## Raw data and terminal screenshots

[Original JSON](raw.json) · [Raw CSV](raw.csv) · [All screenshots](../Screenshots/Assignment2/README.md) · [Terminal walkthrough](walkthrough.js)

The CSV contains all 360 source rows in their original order. Use Extended JSON to preserve date types. The CSV is for spreadsheet viewing.

The screenshots capture the local MongoDB Shell run in an xterm.js terminal. The walkthrough prints each code block before execution, adds diagnostic counts and uses compact array output. Run `mongosh --quiet --file walkthrough.js` from this directory to replay the steps. It clears the terminal between blocks. See [results.txt](results.txt) for the full output of [run.js](run.js).
