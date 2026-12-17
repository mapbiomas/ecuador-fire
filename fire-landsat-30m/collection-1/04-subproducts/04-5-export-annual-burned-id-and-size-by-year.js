/**
 * @name
 *      04-5-export-annual-burned-id-and-size-by-year.js
 *
 * @description
 *      MapBiomas Fire Ecuador - Collection 1. Fire scar ID and size per year.
 *
 *      From the fire scar polygons of each year (vectorized after 04-4),
 *      builds two multiband images, one band per year:
 *
 *        annual_burned_id        'scar_id_<year>': ID of the scar (property 'id')
 *        annual_burned_area_ha   'scar_area_ha_<year>': area of the scar (ha)
 *
 * @usage
 *      1. Vectorize the annual burned area (04-4 and the Colab notebook) and
 *         upload one FeatureCollection per year.
 *      2. Check PARAMS (years and the vector asset template), run and start
 *         the two export tasks.
 *
 * @inputs
 *      One FeatureCollection per year: PARAMS.vectorTemplate with 'YEAR'
 *      replaced by the year. Features need the property 'id'.
 *
 * @outputs
 *      <ASSETS_ROOT>/FINAL_PRODUCTS/mapbiomas_ecuador_fire_collection<collection>_annual_burned_id_v<outputVersion>
 *      <ASSETS_ROOT>/FINAL_PRODUCTS/mapbiomas_ecuador_fire_collection<collection>_annual_burned_area_ha_v<outputVersion>
 *
 * @author
 *      MapBiomas Fire network - IPAM (Wallace Silva, Vera Arruda);
 *      adapted by the MapBiomas Ecuador team (EcoCiencia)
 *
 * @version
 *      1.0.0 (2026-04)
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

  years: { first: 2013, last: 2025 },

  outputVersion: 1,

  // Fire scar polygons of each year: 'YEAR' is replaced by the year.
  // Alternative (project assets):
  //   'projects/mapbiomas-ecuador/assets/FIRE/COLLECTION1/FINAL_PRODUCTS/annual-burned-vectors/mbfogo-col1-YEAR-v1'
  vectorTemplate: 'projects/mapbiomas-public/assets/ecuador/fire/collection1/' +
    'mapbiomas_ecuador_fire_collection1_annual_burned_v1_vectors/annual_burned-ecuador_burned_area_YEAR',

  scale: 30
};


// =============================================================================
// 2. ASSETS AND CONSTANTS
// =============================================================================

var OUTPUT_PATH = 'projects/mapbiomas-' + PARAMS.country + '/assets/FIRE/COLLECTION' + PARAMS.collection + '/FINAL_PRODUCTS/';
var OUTPUT_PREFIX = 'mapbiomas_' + PARAMS.country + '_fire_collection' + PARAMS.collection + '_';
var OUTPUT_SUFFIX = '_v' + PARAMS.outputVersion;

var REGIONS_ASSET = 'projects/mapbiomas-' + PARAMS.country + '/assets/FIRE/AUXILIARY_DATA/regiones_fuego_' +
  PARAMS.country + '_v1';

var YEARS = [];
for (var y = PARAMS.years.first; y <= PARAMS.years.last; y++) { YEARS.push(y); }


// =============================================================================
// 3. SCAR ID AND AREA
// =============================================================================

var exportRegion = ee.FeatureCollection(REGIONS_ASSET).geometry().convexHull(1000);

var scarId = ee.Image().select();
var scarArea = ee.Image().select();

YEARS.forEach(function (year) {
  var scars = ee.FeatureCollection(PARAMS.vectorTemplate.replace('YEAR', String(year)))
    .map(function (feature) {
      return feature.set('area_ha', feature.geometry().area().int().divide(10000));
    });

  scarId = scarId.addBands(ee.Image().paint(scars, 'id').rename('scar_id_' + year).int());
  scarArea = scarArea.addBands(ee.Image().paint(scars, 'area_ha').rename('scar_area_ha_' + year).float());
});

print('Scar ID', scarId);
print('Scar area (ha)', scarArea);


// =============================================================================
// 4. MAP (last year)
// =============================================================================

var lastYear = PARAMS.years.last;
Map.addLayer(scarId, {}, 'Scar ID (all years)', false);
Map.addLayer(scarArea, {}, 'Scar area (all years)', false);
Map.addLayer(scarId.select('scar_id_' + lastYear).randomVisualizer(), {}, 'Scar ID ' + lastYear);
Map.addLayer(scarArea.select('scar_area_ha_' + lastYear), { min: 100, max: 100000 }, 'Scar area (ha) ' + lastYear);


// =============================================================================
// 5. EXPORT
// =============================================================================

[
  { name: 'annual_burned_id', image: scarId, pyramiding: 'mode' },
  { name: 'annual_burned_area_ha', image: scarArea, pyramiding: 'median' }
].forEach(function (output) {
  var fileName = OUTPUT_PREFIX + output.name + OUTPUT_SUFFIX;

  Export.image.toAsset({
    image: output.image,
    description: 'Fire-' + fileName,
    assetId: OUTPUT_PATH + fileName,
    pyramidingPolicy: { '.default': output.pyramiding },
    region: exportRegion,
    scale: PARAMS.scale,
    maxPixels: 1e11,
    overwrite: true
  });
});
