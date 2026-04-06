const fs = require('fs');
const path = require('path');

// Years: 2021-2033
const years = [2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

// Geographies with their region grouping
const regions = {
  "North America": ["U.S.", "Canada"],
  "Europe": ["U.K.", "Germany", "Italy", "France", "Spain", "Russia", "Rest of Europe"],
  "Asia Pacific": ["China", "India", "Japan", "South Korea", "ASEAN", "Australia", "Rest of Asia Pacific"],
  "Latin America": ["Brazil", "Argentina", "Mexico", "Rest of Latin America"],
  "Middle East & Africa": ["GCC", "South Africa", "Rest of Middle East & Africa"]
};

// New segment definitions with market share splits (proportions within each segment type)
// Menthol market segments
const segmentTypes = {
  "By Product Grade": {
    "Pharma/Pharmacopeia Grade": 0.45,
    "Food/Flavor Grade": 0.35,
    "Fragrance / Cosmetic / Technical Grade": 0.20
  },
  "By Product Type": {
    "L-Menthol / Levomenthol": 0.45,
    "DL-Menthol / Racemic Menthol": 0.25,
    "Isomenthol": 0.13,
    "Neomenthol": 0.10,
    "Other Menthol Isomers (Neoisomenthol)": 0.07
  },
  "By Source": {
    "Fossil/Petrochemical-based Synthetic Route": 0.40,
    "Terpene-based Synthetic Route": 0.42,
    "Bio-based Synthetic / Renewable-content Route": 0.18
  },
  "By Form": {
    "Crystals/Flakes": 0.55,
    "Pellets/Tablets/Granules": 0.28,
    "Molten/Liquid Form": 0.17
  },
  "By End User": {
    "Oral Care & Dentifrice Manufacturers": 0.30,
    "OTC / Cough-Cold / Pharma Manufacturers": 0.25,
    "Food, Confectionery & Beverage Manufacturers": 0.20,
    "Personal Care & Cosmetics Manufacturers": 0.15,
    "Flavor & Fragrance Companies": 0.10
  },
  "By Distribution Channel": {
    "Direct B2B / Key Account Supply": 0.55,
    "Authorized Distributors / Ingredient Distributors": 0.30,
    "Chemical Traders / Spot Procurement Channels": 0.15
  }
};

// Sub-segments for hierarchical segment types (children with share of parent)
const subSegments = {};

// Regional base values (USD Million) for 2021 - total menthol market per region
// Global Menthol market ~$300M in 2021, growing ~12% CAGR
const regionBaseValues = {
  "North America": 75,
  "Europe": 65,
  "Asia Pacific": 110,
  "Latin America": 30,
  "Middle East & Africa": 20
};

// Country share within region (must sum to ~1.0)
const countryShares = {
  "North America": { "U.S.": 0.82, "Canada": 0.18 },
  "Europe": { "U.K.": 0.18, "Germany": 0.22, "Italy": 0.12, "France": 0.16, "Spain": 0.10, "Russia": 0.08, "Rest of Europe": 0.14 },
  "Asia Pacific": { "China": 0.28, "India": 0.12, "Japan": 0.25, "South Korea": 0.12, "ASEAN": 0.10, "Australia": 0.07, "Rest of Asia Pacific": 0.06 },
  "Latin America": { "Brazil": 0.45, "Argentina": 0.15, "Mexico": 0.25, "Rest of Latin America": 0.15 },
  "Middle East & Africa": { "GCC": 0.45, "South Africa": 0.25, "Rest of Middle East & Africa": 0.30 }
};

// Growth rates (CAGR) per region - slightly different for variety
const regionGrowthRates = {
  "North America": 0.115,
  "Europe": 0.108,
  "Asia Pacific": 0.145,
  "Latin America": 0.125,
  "Middle East & Africa": 0.118
};

// Segment-specific growth multipliers (relative to regional base CAGR)
const segmentGrowthMultipliers = {
  "By Product Grade": {
    "Pharma/Pharmacopeia Grade": 1.10,
    "Food/Flavor Grade": 1.00,
    "Fragrance / Cosmetic / Technical Grade": 0.95
  },
  "By Product Type": {
    "L-Menthol / Levomenthol": 1.08,
    "DL-Menthol / Racemic Menthol": 0.95,
    "Isomenthol": 1.05,
    "Neomenthol": 1.00,
    "Other Menthol Isomers (Neoisomenthol)": 0.90
  },
  "By Source": {
    "Fossil/Petrochemical-based Synthetic Route": 0.88,
    "Terpene-based Synthetic Route": 1.00,
    "Bio-based Synthetic / Renewable-content Route": 1.25
  },
  "By Form": {
    "Crystals/Flakes": 0.98,
    "Pellets/Tablets/Granules": 1.08,
    "Molten/Liquid Form": 1.05
  },
  "By End User": {
    "Oral Care & Dentifrice Manufacturers": 1.05,
    "OTC / Cough-Cold / Pharma Manufacturers": 1.10,
    "Food, Confectionery & Beverage Manufacturers": 1.00,
    "Personal Care & Cosmetics Manufacturers": 1.12,
    "Flavor & Fragrance Companies": 1.02
  },
  "By Distribution Channel": {
    "Direct B2B / Key Account Supply": 1.05,
    "Authorized Distributors / Ingredient Distributors": 1.00,
    "Chemical Traders / Spot Procurement Channels": 0.92
  }
};

// Sub-segment growth multipliers (relative to parent segment growth)
const subSegmentGrowthMultipliers = {};

// Volume multiplier: units per USD Million (rough: ~500 units per $1M for perfusion devices)
const volumePerMillionUSD = 480;

// Seeded pseudo-random for reproducibility
let seed = 42;
function seededRandom() {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

function addNoise(value, noiseLevel = 0.03) {
  return value * (1 + (seededRandom() - 0.5) * 2 * noiseLevel);
}

function roundTo1(val) {
  return Math.round(val * 10) / 10;
}

function roundToInt(val) {
  return Math.round(val);
}

function generateTimeSeries(baseValue, growthRate, roundFn) {
  const series = {};
  for (let i = 0; i < years.length; i++) {
    const year = years[i];
    const rawValue = baseValue * Math.pow(1 + growthRate, i);
    series[year] = roundFn(addNoise(rawValue));
  }
  return series;
}

function generateData(isVolume) {
  const data = {};
  const roundFn = isVolume ? roundToInt : roundTo1;
  const multiplier = isVolume ? volumePerMillionUSD : 1;

  // Helper to generate segment data for a geography (region or country)
  function generateSegmentData(geoBase, geoGrowth) {
    const geoData = {};
    for (const [segType, segments] of Object.entries(segmentTypes)) {
      geoData[segType] = {};
      for (const [segName, share] of Object.entries(segments)) {
        const segGrowth = geoGrowth * segmentGrowthMultipliers[segType][segName];
        const segBase = geoBase * share;
        const shareVariation = 1 + (seededRandom() - 0.5) * 0.1;
        geoData[segType][segName] = generateTimeSeries(segBase * shareVariation, segGrowth, roundFn);

        // Generate sub-segments if they exist
        // Keep parent-level aggregated data AND add children alongside it
        if (subSegments[segType] && subSegments[segType][segName]) {
          const parentTimeSeries = geoData[segType][segName]; // Already generated above
          // Convert parent to an aggregation node: keep year data + add _aggregated flag + add children
          const parentNode = { ...parentTimeSeries, _aggregated: true };
          for (const [subName, subShare] of Object.entries(subSegments[segType][segName])) {
            const subGrowthMult = subSegmentGrowthMultipliers[segType][segName][subName];
            const subGrowth = segGrowth * subGrowthMult;
            const subBase = segBase * shareVariation * subShare;
            parentNode[subName] = generateTimeSeries(subBase, subGrowth, roundFn);
          }
          geoData[segType][segName] = parentNode;
        }
      }
    }
    return geoData;
  }

  // Generate data for each region and country
  for (const [regionName, countries] of Object.entries(regions)) {
    const regionBase = regionBaseValues[regionName] * multiplier;
    const regionGrowth = regionGrowthRates[regionName];

    // Region-level data
    data[regionName] = generateSegmentData(regionBase, regionGrowth);

    // Add "By Country" for each region
    data[regionName]["By Country"] = {};
    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const countryGrowthVariation = 1 + (seededRandom() - 0.5) * 0.06;
      const countryBase = regionBase * cShare;
      const countryGrowth = regionGrowth * countryGrowthVariation;
      data[regionName]["By Country"][country] = generateTimeSeries(countryBase, countryGrowth, roundFn);
    }

    // Country-level data
    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const countryBase = regionBase * cShare;
      const countryGrowthVariation = 1 + (seededRandom() - 0.5) * 0.04;
      const countryGrowth = regionGrowth * countryGrowthVariation;

      data[country] = generateSegmentData(countryBase, countryGrowth);
    }
  }

  return data;
}

// Generate both datasets
seed = 42;
const valueData = generateData(false);
seed = 7777;
const volumeData = generateData(true);

// Write files
const outDir = path.join(__dirname, 'public', 'data');
fs.writeFileSync(path.join(outDir, 'value.json'), JSON.stringify(valueData, null, 2));
fs.writeFileSync(path.join(outDir, 'volume.json'), JSON.stringify(volumeData, null, 2));

console.log('Generated value.json and volume.json successfully');
console.log('Value geographies:', Object.keys(valueData).length);
console.log('Volume geographies:', Object.keys(volumeData).length);
console.log('Segment types:', Object.keys(valueData['North America']));
console.log('Sample - North America, By Type:', JSON.stringify(valueData['North America']['By Type'], null, 2));
