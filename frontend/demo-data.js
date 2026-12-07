// Pre-made sample result used by Demo mode (no API call).
const DEMO = {
  match_score:58, verdict:"Promising start — key analyst skills missing",
  summary:"Strong CS foundation with Python and MySQL, but the resume reads like a general developer profile. There's no evidence of data analysis tools (Power BI/Tableau, Pandas) and the bullets describe duties instead of results.",
  score_breakdown:[
    {category:"Skills match",score:55,comment:"Python, MySQL and Excel fit; no Pandas, Power BI/Tableau or statistics."},
    {category:"Experience relevance",score:50,comment:"Internship was testing and data entry; only the recommender project touches data."},
    {category:"Impact & achievements",score:35,comment:"No numbers anywhere; bullets like 'Attended daily meetings' add nothing."},
    {category:"ATS & keywords",score:60,comment:"Standard headings are good; missing role keywords like 'dashboard' and 'data cleaning'."},
    {category:"Formatting & clarity",score:80,comment:"Clean one-page layout, easy to scan."}],
  matched_skills:["Python","MySQL","Excel","Git","Problem solving"],
  skill_gaps:[
    {skill:"Pandas & NumPy",priority:"high",why_it_matters:"Core of almost every analyst job posting.",how_to_learn:"Kaggle's free Pandas course, then clean one real dataset."},
    {skill:"Power BI or Tableau",priority:"high",why_it_matters:"Recruiters expect dashboard samples.",how_to_learn:"Build one dashboard from a public dataset and link it."},
    {skill:"Advanced SQL (joins, window functions)",priority:"medium",why_it_matters:"Interview rounds test SQL heavily.",how_to_learn:"Practice 2 problems a day on LeetCode or HackerRank SQL."},
    {skill:"Statistics basics",priority:"medium",why_it_matters:"Needed to explain trends and A/B tests.",how_to_learn:"Khan Academy statistics unit."},
    {skill:"Data storytelling",priority:"low",why_it_matters:"Analysts must present insights to non-tech teams.",how_to_learn:"Write a short insight summary for each project."}],
  missing_ats_keywords:["Pandas","Power BI","Tableau","Data cleaning","Dashboard","KPI","Data visualization","Statistical analysis"],
  improvements:[
    {section:"Projects",issue:"Movie Recommender is vague",fix:"Name the dataset, the method and the result, e.g. accuracy or number of users."},
    {section:"Experience",issue:"Duties, not achievements",fix:"Start each bullet with an action verb and add a measurable outcome."},
    {section:"Skills",issue:"No analyst tools listed",fix:"Add Pandas and Power BI once you've used them in a project."},
    {section:"Header",issue:"No portfolio link for data work",fix:"Add a GitHub or Kaggle link showing analysis notebooks."},
    {section:"Summary",issue:"Missing professional summary",fix:"Add 2 lines saying you're targeting Data Analyst roles and what you bring."}],
  bullet_rewrites:[
    {original:"Responsible for testing the website",improved:"Tested 40+ website features and logged [X] bugs, cutting release issues by [X%]",why:"Action verb plus scale and outcome."},
    {original:"Helped the team with data entry and reports",improved:"Cleaned and compiled weekly sales data into Excel reports used by a 6-person team",why:"Reframes the task as data work, which matches the role."},
    {original:"Worked on a recommendation system using Python",improved:"Built a Python movie recommender on 100K ratings using collaborative filtering, reaching [X%] precision",why:"Shows the dataset size, the method and the result."}],
  upskilling_plan:[
    {week:"Week 1",focus:"Pandas basics + clean one Kaggle dataset"},
    {week:"Week 2",focus:"SQL joins and window functions, daily practice"},
    {week:"Week 3",focus:"Build a Power BI dashboard project"},
    {week:"Week 4",focus:"Statistics basics + update resume and GitHub"}],
  interview_questions:[
    {question:"How would you handle missing values in a dataset?",tip:"Mention dropping, filling with mean/median, and checking why the data is missing."},
    {question:"Write a SQL query for the top 3 products by sales in each region.",tip:"Use a window function like RANK() with PARTITION BY."},
    {question:"Tell me about your recommender project.",tip:"Explain the data, your approach and one measurable result."},
    {question:"How would you explain a sales dip to a manager?",tip:"Use one clear chart and a simple story: what changed, why, what to do."}]
};
