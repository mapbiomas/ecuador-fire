/**
 * @name
 *      04-3-year-last-fire.js
 *
 * @description
 *      MapBiomas Fire Ecuador - Collection 1. Year of the last fire.
 *
 *      From the annual burned area (output of 04-1), builds one band per
 *      year with the year of the most recent fire: going through the years
 *      in order, a pixel burned in a year takes that year, otherwise it keeps
 *      the year of the previous fire. Pixels never burned are masked.
 *
 *          burned in:              2015          2020
 *          year of the series:  2014  2015  2016 ... 2020  2021
 *          value:                 -   2015  2015 ... 2020  2020
 *
 *      NOTE: the band of each year is named with the NEXT year
 *      ('year_last_fire_<year + 1>'), as in the original script: the band
 *      'year_last_fire_2025' holds the last fire up to 2024.
 *
 * @usage
 *      1. Run 04-1 first.
 *      2. Check PARAMS, run, review the layers and start the export task.
 *
 * @inputs
 *      <ASSETS_ROOT>/FINAL_PRODUCTS/mapbiomas_ecuador_fire_collection<collection>_annual_burned_v<inputVersion>  (04-1)
 *
 * @outputs
 *      <ASSETS_ROOT>/FINAL_PRODUCTS/mapbiomas_ecuador_fire_collection<collection>_year_last_fire_v<outputVersion>
 *      bands 'year_last_fire_<year>' (uint16).
 *
 * @author
 *      MapBiomas Fire network - IPAM (Wallace Silva, Vera Arruda);
 *      adapted by the MapBiomas Ecuador team (EcoCiencia)
 *
 * @version
 *      1.0.0 (2026-07)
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

  // Band shown in the map ('year_last_fire_<previewYear>').
  previewYear: 2025,
  // Range of the color ramp of the map.
  previewRange: { min: 2013, max: 2025 },

  scale: 30
};


// =============================================================================
// 2. ASSETS AND CONSTANTS
// =============================================================================

var OUTPUT_PATH = 'projects/mapbiomas-' + PARAMS.country + '/assets/FIRE/COLLECTION' + PARAMS.collection + '/FINAL_PRODUCTS/';
var OUTPUT_PREFIX = 'mapbiomas_' + PARAMS.country + '_fire_collection' + PARAMS.collection + '_';

var INPUT_ASSET = OUTPUT_PATH + OUTPUT_PREFIX + 'annual_burned_v' + PARAMS.inputVersion;
var OUTPUT_NAME = OUTPUT_PREFIX + 'year_last_fire_v' + PARAMS.outputVersion;

var PALETTE = [
  '010b7b', '01177c', '00227e', '002d80', '004284', '004c86',
  '00608a', '026b8d', '008998', '26a09e', '5db9ad', '94d2bd',
  '9fbd98', 'aaa772', 'bf7c27', 'c45905', 'b93c0c', 'b42e0f',
  'ae2012', 'aa2016', 'a6211a', 'a3211e', '9b2226', '901417',
  '810000', '810000', '750000'
];


// =============================================================================
// 3. YEAR OF THE LAST FIRE
// =============================================================================

// One band per year: 'burned_area_<year>'.
var burned = ee.Image(INPUT_ASSET);

/** Adds the band of one year: that year where burned, else the previous value. */
function addYear(bandName, previous) {
  bandName = ee.String(bandName);
  previous = ee.Image(previous);
  var year = ee.Number.parse(bandName.slice(-4)).int();

  var current = previous.slice(-1)
    .where(burned.select(bandName), year)
    .rename(ee.String('year_last_fire_').cat(year.add(1)));   // named with the next year

  return previous.addBands(current);
}

// The first band (0) only starts the iteration and is removed.
var yearLastFire = ee.Image(burned.bandNames().iterate(addYear, ee.Image(0)))
  .slice(1)
  .selfMask()
  .uint16();

print('Year of the last fire', yearLastFire);


// =============================================================================
// 4. MAP
// =============================================================================

Map.addLayer(yearLastFire,
  { bands: ['year_last_fire_' + PARAMS.previewYear], min: PARAMS.previewRange.min, max: PARAMS.previewRange.max, palette: PALETTE },
  'Year of the last fire (band ' + PARAMS.previewYear + ')');
Map.addLayer(burned, { bands: 'burned_area_' + PARAMS.previewYear, min: 0, max: 1, palette: ['000000', 'ff0000'] },
  'Burned area ' + PARAMS.previewYear, false);
Map.centerObject(burned.geometry(), 6);


// =============================================================================
// 5. EXPORT
// =============================================================================

Export.image.toAsset({
  image: yearLastFire,
  description: OUTPUT_NAME,
  assetId: OUTPUT_PATH + OUTPUT_NAME,
  pyramidingPolicy: { '.default': 'mode' },
  region: burned.geometry(),
  scale: PARAMS.scale,
  maxPixels: 1e13,
  overwrite: true
});
