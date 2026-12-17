/**
 * @name
 *      04-1-burned-area-products-monthly-annual-coverage.js
 *
 * @description
 *      MapBiomas Fire Ecuador - Collection 1. Subproducts of the burned area.
 *
 *      From the classified fire scars (one image per year, value = month of
 *      the fire), builds and exports four multiband images, one band per year:
 *
 *        monthly_burned_coverage   month * 100 + land-cover class (e.g. 803 = August, class 3)
 *        annual_burned_coverage    land-cover class of the burned pixels
 *        monthly_burned            month of the fire (1-12)
 *        annual_burned             1 = burned
 *
 *      The years are read from the fire collection (property 'year'). Years
 *      after the last year of the land-cover collection use its last year.
 *
 * @usage
 *      1. Check PARAMS (collection, versions, land-cover asset).
 *      2. Run and start the four export tasks from the Tasks tab.
 *
 * @inputs
 *      - Fire scars: <ASSETS_ROOT>/CLASSIFICATION_COLLECTIONS/collection<collection>_fire_mask_v<inputVersion>
 *      - Land cover (MapBiomas Ecuador): PARAMS.landcoverAsset
 *      - Fire regions: AUXILIARY_DATA/regiones_fuego_ecuador_v1 (export area)
 *
 * @outputs
 *      <ASSETS_ROOT>/FINAL_PRODUCTS/mapbiomas_ecuador_fire_collection<collection>_<product>_v<outputVersion>
 *      <product> = monthly_burned_coverage, annual_burned_coverage (bands 'burned_coverage_<year>'),
 *                  monthly_burned (bands 'burned_monthly_<year>'), annual_burned (bands 'burned_area_<year>').
 *
 * @author
 *      MapBiomas Fire network - IPAM (Wallace Silva, Vera Arruda);
 *      adapted by the MapBiomas Ecuador team (EcoCiencia)
 *
 * @version
 *      1.0.0 (2026-09)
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

  inputVersion: 1,                  // fire mask (classification)
  outputVersion: 1,

  // MapBiomas Ecuador land-cover collection used to add the class.
  landcoverAsset: 'projects/mapbiomas-public/assets/ecuador/lulc/collection3/mapbiomas_ecuador_collection3_coverage_v3',

  scale: 30,
  crs: 'EPSG:3857'
};


// =============================================================================
// 2. ASSETS AND CONSTANTS
// =============================================================================

var ASSETS_ROOT = 'projects/mapbiomas-' + PARAMS.country + '/assets/FIRE/COLLECTION' + PARAMS.collection;

var INPUT_ASSET = ASSETS_ROOT + '/CLASSIFICATION_COLLECTIONS/collection' + PARAMS.collection +
  '_fire_mask_v' + PARAMS.inputVersion;
var OUTPUT_PATH = ASSETS_ROOT + '/FINAL_PRODUCTS/';
var REGIONS_ASSET = 'projects/mapbiomas-' + PARAMS.country + '/assets/FIRE/AUXILIARY_DATA/regiones_fuego_' +
  PARAMS.country + '_v1';

var OUTPUT_PREFIX = 'mapbiomas_' + PARAMS.country + '_fire_collection' + PARAMS.collection + '_';
var OUTPUT_SUFFIX = '_v' + PARAMS.outputVersion;


// =============================================================================
// 3. FUNCTIONS
// =============================================================================

/** Band names '<prefix><year>' for a list of years (ee.List). */
function yearBandNames(years, prefix) {
  return years.map(function (year) {
    return ee.String(prefix).cat(ee.Number(year).int().format('%d'));
  });
}

/**
 * Land cover with one band per year of `years`. A year missing from the
 * land-cover collection takes its last band.
 */
function landcoverForYears(landcover, years) {
  var bandList = landcover.bandNames();
  var lastBand = landcover.select([bandList.get(-1)]);

  var images = years.map(function (year) {
    var bandName = ee.String('classification_').cat(ee.Number(year).int().format('%d'));
    return ee.Image(ee.Algorithms.If(
      bandList.contains(bandName),
      landcover.select([bandName]),
      lastBand.rename(bandName)
    ));
  });

  return ee.ImageCollection.fromImages(images).toBands()
    .rename(yearBandNames(years, 'classification_'));
}


// =============================================================================
// 4. PRODUCTS
// =============================================================================

var regions = ee.FeatureCollection(REGIONS_ASSET);
var exportRegion = regions.geometry().convexHull(1000);

var fireCollection = ee.ImageCollection(INPUT_ASSET);

// Years of the fire collection.
var startYear = ee.Number(fireCollection.aggregate_min('year')).int();
var endYear = ee.Number(fireCollection.aggregate_max('year')).int();
var years = ee.List.sequence(startYear, endYear);

print('First year', startYear);
print('Last year', endYear);

var landcover = landcoverForYears(ee.Image(PARAMS.landcoverAsset), years);

// Month of the fire, one band per year.
var burnedMonth = ee.ImageCollection.fromImages(years.map(function (year) {
  return fireCollection.filter(ee.Filter.eq('year', ee.Number(year).int())).mosaic();
}))
  .toBands()
  .rename(yearBandNames(years, 'burned_coverage_'))
  .selfMask();

var products = [
  {
    // month * 100 + land-cover class
    name: 'monthly_burned_coverage',
    image: burnedMonth.multiply(100).add(landcover).uint16()
  },
  {
    // land-cover class of the burned pixels
    name: 'annual_burned_coverage',
    image: burnedMonth.gte(1).multiply(landcover).uint8()
  },
  {
    // month of the fire (1-12)
    name: 'monthly_burned',
    image: burnedMonth.rename(yearBandNames(years, 'burned_monthly_')).uint8()
  },
  {
    // 1 = burned
    name: 'annual_burned',
    image: burnedMonth.gt(0).rename(yearBandNames(years, 'burned_area_')).uint8()
  }
];


// =============================================================================
// 5. EXPORT
// =============================================================================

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
    crs: PARAMS.crs,
    maxPixels: 1e13,
    overwrite: true
  });
});
