/**
 * @name
 *      04-2-burned-area-frequency-accumulated-coverage.js
 *
 * @description
 *      MapBiomas Fire Ecuador - Collection 1. Frequency and accumulated burned area.
 *
 *      From the annual burned area (output of 04-1), builds one band for
 *      every period that starts or ends at the first or last year
 *      ('fire_frequency_<first>_<year>' and 'fire_frequency_<year>_<last>'):
 *
 *        frequency_burned               number of years burned in the period
 *        frequency_burned_coverage      frequency * 100 + land-cover class of the last year of the period
 *        accumulated_burned             1 = burned at least once in the period
 *        accumulated_burned_coverage    land-cover class of the pixels burned in the period
 *
 *      Example for a pixel burned in 2015 and 2020 (series 2013-2025):
 *          fire_frequency_2013_2016 = 1,  fire_frequency_2013_2025 = 2,
 *          fire_frequency_2018_2025 = 1.
 *
 *      The years are read from the band names of the annual burned area.
 *
 * @usage
 *      1. Run 04-1 first.
 *      2. Check PARAMS, run, review the layers and start the four export tasks.
 *
 * @inputs
 *      - <ASSETS_ROOT>/FINAL_PRODUCTS/mapbiomas_ecuador_fire_collection<collection>_annual_burned_v<inputVersion>  (04-1)
 *      - Land cover (MapBiomas Ecuador): PARAMS.landcoverAsset
 *
 * @outputs
 *      <ASSETS_ROOT>/FINAL_PRODUCTS/mapbiomas_ecuador_fire_collection<collection>_<product>_v<outputVersion>
 *      bands 'fire_frequency_<start>_<end>' (frequency products) and
 *      'fire_accumulated_<start>_<end>' (accumulated products).
 *
 * @author
 *      MapBiomas Fire network - IPAM (Wallace Silva, Vera Arruda);
 *      adapted by the MapBiomas Ecuador team (EcoCiencia)
 *
 * @version
 *      1.0.0 (2026-11)
 *
 * @theme
 *      Fire
 *
 * @collection
 *      1
 */


// =============================================================================
// 1. PARAMETERS
// =============================================================================

var PARAMS = {
  country: 'ecuador',
  collection: '1',

  inputVersion: 1,                  // annual burned area (04-1)
  outputVersion: 1,

  // MapBiomas Ecuador land-cover collection used to add the class.
  landcoverAsset: 'projects/mapbiomas-public/assets/ecuador/lulc/collection3/mapbiomas_ecuador_collection3_coverage_v3',

  // Year shown in the map (period first year -> previewYear).
  previewYear: 2024,

  scale: 30
};


// =============================================================================
// 2. MODULES, ASSETS AND CONSTANTS
// =============================================================================

var firePalettes = require('users/mapbiomasworkspace1/mapbiomas-fire:00_Tools/Palettes.js');
var lulcPalettes = require('users/mapbiomas/modules:Palettes.js');

var OUTPUT_PATH = 'projects/mapbiomas-' + PARAMS.country + '/assets/FIRE/COLLECTION' + PARAMS.collection + '/FINAL_PRODUCTS/';
var OUTPUT_PREFIX = 'mapbiomas_' + PARAMS.country + '_fire_collection' + PARAMS.collection + '_';
var OUTPUT_SUFFIX = '_v' + PARAMS.outputVersion;

var INPUT_ASSET = OUTPUT_PATH + OUTPUT_PREFIX + 'annual_burned_v' + PARAMS.inputVersion;


// =============================================================================
// 3. FUNCTIONS
// =============================================================================

/**
 * Land cover with one band per year of `years` (client-side list). A year
 * missing from the land-cover collection takes its last band.
 */
function landcoverForYears(landcover, years) {
  var bandList = landcover.bandNames();
  var lastBand = landcover.select([bandList.get(-1)]);

  return ee.Image.cat(years.map(function (year) {
    var bandName = 'classification_' + year;
    return ee.Image(ee.Algorithms.If(
      bandList.contains(bandName),
      landcover.select([bandName]),
      lastBand.rename(bandName)
    ));
  }));
}

/**
 * Cumulative fire frequency over `orderedYears`, starting from the first of
 * them. Returns { frequency, coverage }, one band per year, named with
 * `bandName(year)`. Coverage = frequency * 100 + land-cover class of that year.
 */
function cumulativeFrequency(burned, landcover, orderedYears, bandName) {
  var count = ee.Image(0);
  var frequency = [];
  var coverage = [];

  orderedYears.forEach(function (year) {
    count = count.add(burned.select('burned_area_' + year).gt(0).unmask(0));
    var name = bandName(year);
    var freq = count.rename(name).selfMask();
    frequency.push(freq);
    coverage.push(freq.multiply(100).add(landcover.select('classification_' + year)).int16().rename(name));
  });

  return { frequency: ee.Image.cat(frequency), coverage: ee.Image.cat(coverage) };
}

/** Selects the bands of `image` sorted by name. */
function sortBands(image) {
  return image.select(image.bandNames().sort());
}


// =============================================================================
// 4. PRODUCTS (the years are read from the input band names)
// =============================================================================

var annualBurned = ee.Image(INPUT_ASSET);
var landcoverRaw = ee.Image(PARAMS.landcoverAsset);
var exportRegion = landcoverRaw.geometry();

print('Annual burned area', annualBurned);

annualBurned.bandNames().evaluate(function (bandNames) {

  var years = bandNames
    .map(function (name) { return parseInt(name.slice(-4), 10); })
    .sort(function (a, b) { return a - b; });

  var first = years[0];
  var last = years[years.length - 1];
  print('First year', first);
  print('Last year', last);

  var landcover = landcoverForYears(landcoverRaw, years);

  // first -> year: periods that start in the first year.
  var forward = cumulativeFrequency(annualBurned, landcover, years,
    function (year) { return 'fire_frequency_' + first + '_' + year; });

  // year -> last: periods that end in the last year (the full period is
  // already in `forward`, so it is left out).
  var backward = cumulativeFrequency(annualBurned, landcover, years.slice().reverse(),
    function (year) { return 'fire_frequency_' + year + '_' + last; });
  var backwardBands = years.slice(1).map(function (year) { return 'fire_frequency_' + year + '_' + last; });

  var fireFrequency = sortBands(forward.frequency.addBands(backward.frequency.select(backwardBands)));
  var fireFrequencyCoverage = sortBands(forward.coverage.addBands(backward.coverage.select(backwardBands)));

  var accumulatedNames = fireFrequency.bandNames().map(function (name) {
    return ee.String(name).replace('fire_frequency_', 'fire_accumulated_');
  });

  var products = [
    { name: 'frequency_burned', image: fireFrequency.selfMask() },
    { name: 'frequency_burned_coverage', image: fireFrequencyCoverage.selfMask() },
    { name: 'accumulated_burned', image: fireFrequency.gte(1).rename(accumulatedNames).selfMask() },
    { name: 'accumulated_burned_coverage', image: fireFrequencyCoverage.mod(100).int().rename(accumulatedNames).selfMask() }
  ];

  // ---------------------------------------------------------------------------
  // Export
  // ---------------------------------------------------------------------------
  products.forEach(function (product) {
    var fileName = OUTPUT_PREFIX + product.name + OUTPUT_SUFFIX;
    print(product.name, product.image);

    Export.image.toAsset({
      image: product.image,
      description: fileName,
      assetId: OUTPUT_PATH + fileName,
      pyramidingPolicy: { '.default': 'mode' },
      region: exportRegion,
      scale: PARAMS.scale,
      maxPixels: 1e13,
      overwrite: true
    });
  });

  // ---------------------------------------------------------------------------
  // Map (the band names depend on the years read above)
  // ---------------------------------------------------------------------------
  var period = first + '_' + PARAMS.previewYear;
  var nYears = years.length;

  Map.addLayer(annualBurned, { bands: 'burned_area_' + PARAMS.previewYear, palette: ['800000'] },
    'Annual burned area ' + PARAMS.previewYear);
  Map.addLayer(products[0].image, { bands: 'fire_frequency_' + period, min: 1, max: nYears, palette: firePalettes.get('frecuencia13') },
    'Fire frequency ' + period.replace('_', '-'));
  Map.addLayer(products[1].image.mod(100).byte(), { bands: 'fire_frequency_' + period, min: 0, max: 69, palette: lulcPalettes.get('classification9') },
    'Fire frequency - land-cover class ' + PARAMS.previewYear);
  Map.addLayer(products[3].image, { bands: 'fire_accumulated_' + period, min: 0, max: 69, palette: lulcPalettes.get('classification9') },
    'Accumulated burned area - land-cover class ' + period.replace('_', '-'));
  Map.addLayer(products[2].image, { bands: 'fire_accumulated_' + period, palette: ['ff0000'] },
    'Accumulated burned area ' + period.replace('_', '-'));
});
