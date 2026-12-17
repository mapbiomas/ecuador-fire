/**
 * @name
 *      04-4-export-vectorization-annual-burned.js
 *
 * @description
 *      MapBiomas Fire Ecuador - Collection 1. Annual burned area for vectorization.
 *
 *      Exports to Google Drive one binary GeoTIFF per year (1 = burned) from
 *      the annual burned area (output of 04-1). The rasters are then turned
 *      into polygons (fire scars) with the Google Colab notebook of the
 *      MapBiomas Fire network (link printed in the console).
 *
 * @usage
 *      1. Run 04-1 first.
 *      2. Check PARAMS, run and start the export tasks (one per year).
 *      3. Vectorize the rasters with the Colab notebook.
 *
 * @inputs
 *      - <ASSETS_ROOT>/FINAL_PRODUCTS/mapbiomas_ecuador_fire_collection<collection>_annual_burned_v<inputVersion>  (04-1)
 *      - Fire regions: AUXILIARY_DATA/regiones_fuego_ecuador_v1 (export area)
 *
 * @outputs
 *      Google Drive, folder mapbiomas_fire_collection<collection>_ecuador:
 *      mapbiomas_ecuador_fire_collection<collection>_burned_area_<year>.tif
 *
 * @author
 *      MapBiomas Fire network - IPAM;
 *      adapted by the MapBiomas Ecuador team (EcoCiencia)
 *
 * @version
 *      1.0.0 (2026-04-21)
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

  // Year shown in the map.
  previewYear: 2025,

  scale: 30
};


// =============================================================================
// 2. ASSETS AND CONSTANTS
// =============================================================================

var ASSETS_ROOT = 'projects/mapbiomas-' + PARAMS.country + '/assets/FIRE/COLLECTION' + PARAMS.collection;
var OUTPUT_PREFIX = 'mapbiomas_' + PARAMS.country + '_fire_collection' + PARAMS.collection + '_';

var INPUT_ASSET = ASSETS_ROOT + '/FINAL_PRODUCTS/' + OUTPUT_PREFIX + 'annual_burned_v' + PARAMS.inputVersion;
var REGIONS_ASSET = 'projects/mapbiomas-' + PARAMS.country + '/assets/FIRE/AUXILIARY_DATA/regiones_fuego_' +
  PARAMS.country + '_v1';
var DRIVE_FOLDER = 'mapbiomas_fire_collection' + PARAMS.collection + '_' + PARAMS.country;

var COLAB_NOTEBOOK = 'https://colab.research.google.com/drive/17IGlEKKtAC8mD_3iGiWTAHjc7_IUigAz?usp=sharing';

print(
  ui.Label('After exporting the annual binary rasters, vectorize them with the Colab notebook:'),
  ui.Label('Google Colab', {}, COLAB_NOTEBOOK)
);


// =============================================================================
// 3. INPUTS
// =============================================================================

var fire = ee.Image(INPUT_ASSET);
var exportRegion = ee.FeatureCollection(REGIONS_ASSET).geometry().convexHull(1000);

print('Annual burned area', fire);

Map.centerObject(exportRegion, 6);
Map.addLayer(fire, { bands: 'burned_area_' + PARAMS.previewYear, min: 0, max: 1, palette: ['000000', 'ff0000'] },
  'Burned area ' + PARAMS.previewYear);


// =============================================================================
// 4. EXPORT (one binary raster per year)
// =============================================================================

fire.bandNames().evaluate(function (bandNames) {
  bandNames.forEach(function (bandName) {
    var fileName = OUTPUT_PREFIX + bandName;

    Export.image.toDrive({
      image: fire.select(bandName).gte(1).rename(bandName).uint8(),
      description: 'GT_Fuego-' + fileName,
      folder: DRIVE_FOLDER,
      fileNamePrefix: fileName,
      region: exportRegion,
      scale: PARAMS.scale,
      maxPixels: 1e13
    });
  });
});
