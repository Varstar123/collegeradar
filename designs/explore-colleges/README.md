# Explore colleges design concepts

Ten alternative section layouts for CollegeRadar. Generated with built-in image generation; exact prompts are saved in [concepts.json](concepts.json). Mockup figures are illustrative and should be replaced with verified data before implementation.

## 1. Sidebar directory

A full-width search field above results. A persistent 240px LEFT sidebar contains district checkboxes, ownership, courses, fee range and hostel filters. RIGHT results in a clean three-column photo card grid. Each card has campus photo, name, district, Government/Aided/Private tag, available courses, annual tuition, Save and View college. Active filter chips above grid; result count and sort at upper right.

```text
Search + sort
Filters | Card Card Card
        | Card Card Card
```

Image: 01-sidebar-directory.png

## 2. Map and list

Search across the top with district, course and budget dropdowns alongside. Main area split 55% horizontal college list on LEFT and 45% Kerala map on RIGHT with selected location pins. Each list row has small campus thumbnail, college name, town, travel distance, fee and courses. Selecting a pin highlights its row. Include map/list view switch and save control.

```text
Search | Course | Budget
College row | Kerala map
College row | Location pins
```

Image: 02-map-and-list.png

## 3. Course-first explorer

A prominent top search labelled What would you like to study? followed by large illustrated course tabs Computing, Engineering, Design, Science. Under selected Computing show compact district and fee chips. Colleges arranged as two-column wide cards with a Course details strip: selected programme, annual tuition, duration, affiliation and last rank with year/round context. Institution name and location strong.

```text
Study search
Computing Engineering Design Science
Course card | Course card
```

Image: 03-course-first.png

## 4. Guided finder

A calm conversational filtering panel on LEFT, 32% width, titled Let's narrow it down. Three visible steps Where? What course? What budget? with selectable options, progress, reset. RIGHT 68% contains two-column college cards that reflect chosen filters. Each card explains matching preferences with labelled tags like In your district, Course available, Within budget, without invented match scores. Include Edit preferences and results count.

```text
Where / Course / Budget | Result card Result card
Guided controls        | Result card Result card
```

Image: 04-guided-finder.png

## 5. Comparison workbench

Compact search and filters bar at top. Main college results in horizontal rows with checkboxes and shared aligned columns: College, Courses, Annual tuition, Hostel, Admission data. A sticky bottom comparison tray shows three selected college thumbnails and Compare colleges button. Include a right-side preview panel for a selected college with photo and key facts. Data-driven yet spacious.

```text
Search + filters
Select | College | Course | Fees | Hostel
Selected colleges tray + Compare
```

Image: 05-compare-workbench.png

## 6. District atlas

A horizontal strip of Kerala district tabs below the section heading: All Kerala, Ernakulam, Thrissur, Kozhikode, Thiruvananthapuram. Search sits LEFT above tabs, advanced Filters button RIGHT. Below, group colleges by district with a small schematic district map and local heading in LEFT gutter, and two wide image cards to the RIGHT. Card facts emphasize town, transit access, courses, ownership, hostel and fees.

```text
Search                   Filters
District tabs
District map | Card | Card
District map | Card | Card
```

Image: 06-district-atlas.png

## 7. Campus stories

An image-led editorial explorer: search on top with a slim expandable filter rail underneath. Main area has one large featured college card on LEFT and four smaller cards in a two by two grid on RIGHT, with consistent facts visible BELOW photos rather than illegible image overlays. Each card shows name, town, ownership, popular available programmes, fee range, Save. Large card includes campus facilities preview and View college. No arbitrary rankings.

```text
Search + expandable filter rail
Large campus card | Card Card
                  | Card Card
```

Image: 07-campus-stories.png

## 8. Budget lens

Top filter area centered on an adjustable annual tuition range with clearly labelled lower and upper bounds. Search by college above; district/course dropdowns beside budget. Results grouped in three adjacent vertical columns labelled Up to ₹25k, ₹25k–₹75k, Above ₹75k, all marked illustrative. Compact cards show college, location, tuition, extra costs available link, scholarship information status, hostel fee separate. Avoid suggesting total cost equals tuition.

```text
Search + Course + District
Annual tuition range
Under 25k | 25–75k | Above 75k
```

Image: 08-budget-lens.png

## 9. Search-led compact directory

Oversized but clean search input at top reading Search college, course or place, with a visible suggestion dropdown containing colleges, courses and districts grouped. Directly below are removable active filter pills and one More filters button opening a right-hand drawer visibly shown in mockup. Main results use two-column compact horizontal cards: photo left, facts right. Card includes name, district, ownership, course count, tuition and save. Keyboard-friendly visual cues.

```text
Large search + grouped suggestions
Active filter chips
Compact card | Compact card | Filter drawer
```

Image: 09-search-command.png

## 10. Shortlist studio

Three spatial zones: narrow LEFT collapsible filter rail; CENTER two-column college cards; RIGHT 260px persistent My shortlist panel with saved colleges, notes field and Compare button. Search is above center results with sort control. Cards show image, name, district, courses, tuition, ownership and a clear Save control. Right panel explains 3 saved, supports remove and small personal notes, focuses on decision making.

```text
Filters | Search + sort    | My shortlist
        | Card Card        | Saved colleges
        | Card Card        | Notes + Compare
```

Image: 10-shortlist-studio.png

## Recommendation

Start with the sidebar directory, incorporate course-first shortcuts, and add a comparison tray after saving colleges. This supports open-ended browsing and focused decisions without requiring a guided questionnaire.

## Card information priority

Always show college name, district, ownership, relevant courses and Save. Show annual tuition with year and scope, and hostel fees separately when available. Put affiliation, accreditation evidence, programme details and dated admission records in a detail panel. Avoid unsupported scores, rankings or admission predictions.

## Small screens

Use one column, a sticky search and Filters button, an accessible filter sheet, a map/list toggle for the map concept, and a compact bottom shortlist tray. Convert wide comparison layouts to selected-college comparisons rather than squeezing all columns. Keep keyboard focus visible and touch controls at least 44px.

