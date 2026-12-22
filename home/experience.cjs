/* Study, research, awards and service: every entry from cv/academic.html, as [English, Traditional Chinese].
   The homepage time axis and the About page both read this file. lane 0 = study, lane 1 = research. */
const NOW = 2026.86;
const experience = [
  { k: "bs", lane: 0, a: 2017.67, b: 2021.5, short: ["B.S. · NCU", "學士 · 中央大學"], when: ["Sep 2017 – Jun 2021", "2017/9 – 2021/6"], role: ["B.S., Earth Sciences", "地球科學學士"], place: ["National Central University, Taiwan", "國立中央大學"],
    pts: [["Best Undergraduate Student Project and Report in Earth Sciences, 2020.", "2020 年地球科學系最佳大學部專題與報告。"], ["Undergraduate Student Research Project Grant, National Science and Technology Council.", "國科會大專學生研究計畫。"], ["GPA 3.9 / 4.3.", "GPA 3.9 / 4.3。"]] },
  { k: "sinica", lane: 1, tiny: 1, a: 2020.5, b: 2020.67, short: ["Sinica", "中研院"], when: ["Jul – Aug 2020", "2020/7 – 8"], role: ["Undergraduate research intern", "大學部研究實習"], place: ["Institute of Earth Sciences, Academia Sinica", "中央研究院地球科學研究所"],
    pts: [["Stable-isotope hydrology (δD, δ¹⁸O) at Feitsui Reservoir.", "翡翠水庫的穩定同位素水文（δD、δ¹⁸O）。"]] },
  { k: "ms", lane: 0, a: 2021.67, b: 2023.5, short: ["M.S. · NCU", "碩士 · 中央大學"], when: ["Sep 2021 – Jun 2023", "2021/9 – 2023/6"], role: ["M.S., Hydrological and Oceanic Sciences", "水文與海洋科學碩士"], place: ["Surface Hydrology Group, National Central University", "國立中央大學 地表水文研究室"],
    pts: [["Thesis: groundwater flow characteristics of the Taoyuan coastal zone.", "碩士論文：桃園海岸地區的地下水流動特性。"], ["Dean’s Award, College of Earth Sciences, 2023.", "2023 年地球科學學院院長獎。"], ["GPA 4.3 / 4.3.", "GPA 4.3 / 4.3。"]] },
  { k: "ncdr", lane: 1, tiny: 1, a: 2023.5, b: 2023.67, short: ["NCDR", "災防中心"], when: ["Summer 2023", "2023 夏"], role: ["Summer research intern", "暑期研究實習"], place: ["National Science and Technology Center for Disaster Reduction, Taiwan", "國家災害防救科技中心"],
    pts: [["Processed IPCC AR6 downscaled climate-model ensembles for Taiwan.", "處理台灣的 IPCC AR6 降尺度氣候模式系集。"], ["Automated the multi-model comparison in Python and MATLAB.", "用 Python 和 MATLAB 把多模式比較自動化。"]] },
  { k: "ra", lane: 1, a: 2023.67, b: 2024.5, short: ["RA · NCU", "中大 RA"], when: ["2023 – 2024", "2023 – 2024"], role: ["Research assistant", "研究助理"], place: ["Surface Hydrology Group, National Central University", "國立中央大學 地表水文研究室"],
    pts: [["2D and 3D groundwater numerical modeling and calibration for the Taoyuan coastal zone (HydroGeoChem).", "桃園海岸地區的 2D／3D 地下水數值模擬與率定（HydroGeoChem）。"], ["Evaluated nature-based solutions for groundwater and watershed management.", "評估地下水與集水區管理的自然解方。"]] },
  { k: "phd", lane: 0, a: 2024.58, b: NOW, open: 1, short: ["Ph.D. program · Lehigh", "博士班 · Lehigh"], when: ["Aug 2024 – now", "2024/8 至今"], role: ["Ph.D. program, Civil & Environmental Engineering", "土木與環境工程博士班"], place: ["Lehigh University", "Lehigh University"],
    pts: [["Expected December 2027.", "預計 2027 年 12 月畢業。"], ["Advisor: Prof. Y.C. Ethan Yang, Complex Adaptive Water Systems Lab.", "指導教授：Y.C. Ethan Yang，Complex Adaptive Water Systems Lab。"], ["Center for Catastrophe Modeling and Resilience.", "Center for Catastrophe Modeling and Resilience。"]] },
  { k: "caws", lane: 1, a: 2024.58, b: NOW, open: 1, short: ["CAWS Lab · Lehigh", "CAWS Lab · Lehigh"], when: ["Aug 2024 – now", "2024/8 至今"], role: ["Complex Adaptive Water Systems Lab", "Complex Adaptive Water Systems Lab"], place: ["Lehigh University", "Lehigh University"],
    pts: [["Surveyed households in New Jersey and New York about flood adaptation in the Passaic River Basin.", "在紐澤西州與紐約州調查家戶如何因應 Passaic 河流域的洪災。"], ["Built a coupled household and flood-catastrophe model with NFIP premium, payout and deductible rules.", "建立家戶與洪災巨災的耦合模型，含 NFIP 保費、理賠與自負額規則。"], ["Co-authored the 2026 Water Resources Research paper on large language models in human–water simulation.", "共同發表 2026 年 Water Resources Research 論文：大型語言模型用於人水系統模擬。"]] },
];
const awards = [["2023", "Dean’s Award, College of Earth Sciences", "地球科學學院院長獎", "National Central University", "中央大學"],
    ["2021–2023", "Interdisciplinary Research Fellowship", "跨領域研究獎學金", "National Science and Technology Council, Taiwan", "國科會"],
    ["2020", "Best Undergraduate Student Project and Report in Earth Sciences", "地球科學系最佳大學部專題與報告", "National Central University", "中央大學"],
    ["2020–21", "Undergraduate Student Research Project Grant", "大專學生研究計畫", "National Science and Technology Council, Taiwan", "國科會"]];
const service = [["2025 – now|2025 至今", "Graduate Student Committee member", "研究生委員會委員", "Civil & Environmental Engineering, Lehigh University", "理海大學土木與環境工程學系"]];
module.exports = { NOW, experience, awards, service };
