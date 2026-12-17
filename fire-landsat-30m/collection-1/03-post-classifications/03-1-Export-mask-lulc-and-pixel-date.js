/**
 * @name
 *      03-1-Export-mask-lulc-and-pixel-date.js
 *
 * @description
 *      MapBiomas Fire Ecuador - Collection 1. Land-cover mask and month of the fire.
 *
 *      For each classified image (one per fire region and year) of the
 *      collection without mask:
 *        1. Masks the burned pixels that fall on land-cover classes where
 *           fire is not mapped (MASK_CLASSES: beaches and dunes, urban
 *           infrastructure, rocky outcrop, mining, aquaculture, water,
 *           glaciers), using the MapBiomas Ecuador land cover of that year.
 *        2. Removes solitary pixels: groups of 4 or fewer connected pixels
 *           (4 directions).
 *        3. Gives each burned pixel the month of the fire: the band
 *           'monthOfYear' of the fire mosaic of the year (month of the
 *           lowest NBR).
 *        4. Exports the image to the collection with mask (one task per image).
 *
 *      Years after the last year of the land-cover collection use its last year.
 *
 * @usage
 *      1. Set PARAMS. Use `regions` and `years` to export a few images at a
 *         time: each image is a separate task in the Tasks tab.
 *      2. Run, review the layers and start the export tasks.
 *
 * @inputs
 *      - <ASSETS_ROOT>/CLASSIFICATION_COLLECTIONS/collection<collection>_fire_no_mask_v1
 *        (one image per region and year, named ..._<region>_<year>)
 *      - Land cover (MapBiomas Ecuador): PARAMS.landcoverAsset
 *      - Fire mosaics: projects/mapbiomas-mosaics/assets/LANDSAT/FIRE/mosaics-countries
 *
 * @outputs
 *      <ASSETS_ROOT>/CLASSIFICATION_COLLECTIONS/collection<collection>_fire_mask_v1/<image name>
 *      value = month of the fire (1-12); properties year, region, pixel_unit = 'month'.
 *
 * @author
 *      MapBiomas Fire network - IPAM (Wallace Silva, Vera Laísa Arruda);
 *      adapted by the MapBiomas Ecuador team (EcoCiencia)
 *
 * @version
 *      1.0.0 (2026)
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

  // MapBiomas Ecuador land-cover collection used for the mask.
  landcoverAsset: 'projects/mapbiomas-public/assets/ecuador/lulc/collection3/mapbiomas_ecuador_collection3_coverage_v3',

  // Images exported: [] = all. E.g. regions: ['region1', 'region2'], years: [2024].
  regions: [],
  years: [],

  // Solitary pixels: groups with this number of connected pixels or fewer are removed.
  maxSolitaryPixels: 4,

  // true: adds the layers of every exported image (land cover, mosaic,
  // input, mask, result). Turn off to export many images.
  previewLayers: true
};

// Land-cover classes masked (fire is not mapped on them):
//   23 beaches and dunes, 24 urban infrastructure, 29 rocky outcrop,
//   30 mining, 31 aquaculture, 33 water, 34 glaciers.
var MASK_CLASSES = [23, 24, 29, 30, 31, 33, 34];

// Classes masked by fire region (the same in every region of Ecuador).
var MASK_CLASSES_BY_REGION = {
  region1: MASK_CLASSES,
  region2: MASK_CLASSES,
  region3: MASK_CLASSES,
  region4: MASK_CLASSES,
  region5: MASK_CLASSES,
  region6: MASK_CLASSES,
  region7: MASK_CLASSES,
  region8: MASK_CLASSES
};


// =============================================================================
// 2. MODULES, ASSETS AND CONSTANTS
// =============================================================================

var lulcPalette = require('users/mapbiomas/modules:Palettes.js').get('classification9');

var COLLECTIONS_PATH = 'projects/mapbiomas-' + PARAMS.country + '/assets/FIRE/COLLECTION' + PARAMS.collection +
  '/CLASSIFICATION_COLLECTIONS/';
var INPUT_COLLECTION = COLLECTIONS_PATH + 'collection' + PARAMS.collection + '_fire_no_mask_v1';
var OUTPUT_COLLECTION = COLLECTIONS_PATH + 'collection' + PARAMS.collection + '_fire_mask_v1';

var FIRE_MOSAICS = 'projects/mapbiomas-mosaics/assets/LANDSAT/FIRE/mosaics-countries';


// =============================================================================
// 3. FUNCTIONS
// =============================================================================

var landcover = ee.Image(PARAMS.landcoverAsset);
var exportRegion = landcover.geometry();

/** Land cover of a year; years missing from the collection use its last band. */
function landcoverOfYear(year) {
  var bandNames = landcover.bandNames();
  var bandName = 'classification_' + year;
  return ee.Image(ee.Algorithms.If(
    bandNames.contains(bandName),
    landcover.select([bandName]),
    landcover.select([bandNames.get(-1)])
  )).rename(bandName);
}

/** Region and year of an input image, from its name ('..._<country>_..._<region>_<year>'). */
function parseName(assetId) {
  var name = assetId.split('/').slice(-1)[0];
  var parts = name.split('_');
  var country = parts.slice(-4, -3)[0];
  return {
    name: name.replace(/_+/g, '_'),
    year: parseInt(parts.slice(-1)[0], 10),
    region: parts.slice(-2, -1)[0],
    countryLabel: country.slice(0, 1).toUpperCase() + country.slice(1)   // e.g. 'Ecuador' (mosaic property)
  };
}

/** Applies the mask, removes solitary pixels, adds the month and exports one image. */
function exportImage(assetId) {
  var info = parseName(assetId);
  var image = ee.Image(assetId);
  var lulcYear = landcoverOfYear(info.year);

  // 1. Land-cover mask: 1 where the class is one of the masked classes.
  var mask = lulcYear.eq(MASK_CLASSES_BY_REGION[info.region]).reduce('sum').gte(1);
  var masked = image.updateMask(mask.neq(1));

  // 2. Solitary pixels.
  var connections = masked.connectedPixelCount({ maxSize: 100, eightConnected: false });
  masked = masked.where(connections.lte(PARAMS.maxSolitaryPixels), 0)
    .selfMask()
    .reproject('EPSG:4326', null, 30);

  // 3. Month of the fire (month of the lowest NBR in the fire mosaic).
  var mosaic = ee.ImageCollection(FIRE_MOSAICS)
    .filter(ee.Filter.eq('year', info.year))
    .filter(ee.Filter.eq('country', info.countryLabel))
    .first();

  var result = ee.Image(mosaic).select('monthOfYear')
    .updateMask(masked)
    .set({
      source: 'mapbiomas-fuego',
      pixel_unit: 'month',
      name: info.name,
      year: info.year,
      region: info.region,
      'system:time_start': ee.Date.fromYMD(info.year, 1, 1).millis(),
      'system:time_end': ee.Date.fromYMD(info.year + 1, 1, 1).millis()
    });

  if (PARAMS.previewLayers) {
    var label = info.region + ' ' + info.year;
    Map.addLayer(lulcYear, { min: 0, max: 69, palette: lulcPalette }, 'Land cover ' + info.year, false);
    Map.addLayer(mosaic, { min: 3, max: 40, bands: ['swir1', 'nir', 'red'] }, 'Fire mosaic ' + info.year, false);
    Map.addLayer(image, { min: 0, max: 1, palette: ['000000'] }, 'Input (no mask) ' + label, false);
    Map.addLayer(mask.selfMask(), { palette: ['ff0000'] }, 'Masked classes ' + label, false);
    Map.addLayer(masked, { min: 0, max: 1, palette: ['ffff00'] }, 'Masked image ' + label, false);
    Map.addLayer(result, { min: 1, max: 12, palette: ['000000', 'ffffff'] }, 'Result (month) ' + label, false);
  }

  Export.image.toAsset({
    image: result,
    description: info.name,
    assetId: OUTPUT_COLLECTION + '/' + info.name,
    pyramidingPolicy: { '.default': 'mode' },
    region: exportRegion,
    scale: 30,
    maxPixels: 1e13,
    overwrite: true
  });
}


// =============================================================================
// 4. EXPORT
// =============================================================================

print('Input collection', INPUT_COLLECTION, ee.ImageCollection(INPUT_COLLECTION).limit(10));

var assetIds = ee.data.listAssets(INPUT_COLLECTION).assets
  .map(function (asset) { return asset.id; })
  .filter(function (assetId) {
    var info = parseName(assetId);
    return (PARAMS.regions.length === 0 || PARAMS.regions.indexOf(info.region) !== -1) &&
           (PARAMS.years.length === 0 || PARAMS.years.indexOf(info.year) !== -1);
  });

print('Images exported', assetIds.length);

assetIds.forEach(exportImage);
