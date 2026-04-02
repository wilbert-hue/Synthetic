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
    "Pharmaceutical Grade": 0.55,
    "Food Grade": 0.45
  },
  "By Product Type": {
    "L-Menthol": 0.40,
    "DL-Menthol": 0.22,
    "Isomenthol": 0.15,
    "Neomenthol": 0.13,
    "Other Menthol Isomers": 0.10
  },
  "By Source": {
    "Petrochemical-based": 0.35,
    "Turpentine-based": 0.40,
    "Bio-synthetic / Fermentation-assisted": 0.25
  },
  "By Form": {
    "Crystals": 0.50,
    "Granules / Flakes": 0.30,
    "Liquid / Melt": 0.20
  },
  "By End User": {
    "Pharmaceutical Companies": 0.30,
    "FMCG Companies": 0.25,
    "Cosmetic & Personal Care Manufacturers": 0.20,
    "Food & Beverage Manufacturers": 0.15,
    "Flavor & Fragrance Companies": 0.10
  },
  "By Distribution Channel": {
    "B2B": 0.40,
    "Online": 0.25,
    "Offline": 0.35
  }
};

// Sub-segments for hierarchical segment types (children with share of parent)
const subSegments = {
  "By Distribution Channel": {
    "Online": {
      "Company/Brand-owned Websites": 0.45,
      "Third-party E-commerce Platforms": 0.55
    },
    "Offline": {
      "Speciality Chemical Stores": 0.30,
      "Raw Materials Suppliers": 0.30,
      "Wholesale Chemical Markets": 0.25,
      "Others": 0.15
    }
  }
};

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
    "Pharmaceutical Grade": 1.08,
    "Food Grade": 0.93
  },
  "By Product Type": {
    "L-Menthol": 1.05,
    "DL-Menthol": 0.95,
    "Isomenthol": 1.10,
    "Neomenthol": 1.02,
    "Other Menthol Isomers": 0.90
  },
  "By Source": {
    "Petrochemical-based": 0.88,
    "Turpentine-based": 0.95,
    "Bio-synthetic / Fermentation-assisted": 1.25
  },
  "By Form": {
    "Crystals": 0.97,
    "Granules / Flakes": 1.05,
    "Liquid / Melt": 1.12
  },
  "By End User": {
    "Pharmaceutical Companies": 1.10,
    "FMCG Companies": 1.05,
    "Cosmetic & Personal Care Manufacturers": 1.15,
    "Food & Beverage Manufacturers": 0.95,
    "Flavor & Fragrance Companies": 1.00
  },
  "By Distribution Channel": {
    "B2B": 0.92,
    "Online": 1.20,
    "Offline": 0.95
  }
};

// Sub-segment growth multipliers (relative to parent segment growth)
const subSegmentGrowthMultipliers = {
  "By Distribution Channel": {
    "Online": {
      "Company/Brand-owned Websites": 1.10,
      "Third-party E-commerce Platforms": 1.15
    },
    "Offline": {
      "Speciality Chemical Stores": 0.95,
      "Raw Materials Suppliers": 1.00,
      "Wholesale Chemical Markets": 0.92,
      "Others": 1.05
    }
  }
};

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
