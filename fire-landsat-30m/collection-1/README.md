<p align="center">
  <img src="https://github.com/user-attachments/assets/da7fdaf6-597c-481a-a477-dcc8f228b86f" width="220" style="margin-right: 20px;"/>
  <img src="https://github.com/user-attachments/assets/52c8495f-1446-4b26-9025-f2393127f6e5" width="220"/>
</p>

# 🔥 MapBiomas Fire Ecuador – Collection 1

Scripts used by **MapBiomas Fire Ecuador – Collection 1** to map **burned area** in Ecuador, month by month, from 2013 to 2025, with Landsat mosaics, Google Earth Engine and deep learning models (TensorFlow).

The method and most of the code come from the **MapBiomas Fire network**, developed by [IPAM](https://ipam.org.br/) and shared by the countries of the network. The network code is kept as published, with the defaults set for Ecuador; the subproduct scripts were adapted for Ecuador.

## 🌎 Overview

The country is divided into **8 fire regions** (asset `regiones_fuego_ecuador_v1`); samples and models are made by region.

| Region | Name |
|---|---|
| 1, 2 | `ecuador_r1_amazonia`, `ecuador_r2_amazonia` |
| 3, 4 | `ecuador_r3_andes`, `ecuador_r4_andes` |
| 5 – 8 | `ecuador_r5_pacifico` … `ecuador_r8_pacifico` |

```mermaid
flowchart LR
    T["01-1<br/>Toolkit<br/>samples"] --> N["02-1<br/>Notebook<br/>train + classify"]
    N --> NM[("Burned area<br/>no mask<br/>region × year")]
    NM --> M["03-1<br/>Land-cover mask<br/>+ month"]
    M --> FM[("Burned area<br/>with mask")]
    FM --> S1["04-1<br/>Monthly and<br/>annual products"]
    S1 --> S2["04-2<br/>Frequency and<br/>accumulated"]
    S1 --> S3["04-3<br/>Year of the<br/>last fire"]
    S1 --> S4["04-4<br/>Rasters for<br/>vectorization"]
    S4 --> S5["04-5<br/>Scar ID<br/>and size"]
```

## 🔍 How each step works

| Script | What it does |
|---|---|
| **01-1 – Toolkit samples** | Code Editor interface of the network to collect burned / not burned samples on the Landsat mosaics, by fire region, year and month, and to review the classifications against reference data. Samples go to `FIRE/COLLECTION1/SAMPLES` and to the Cloud Storage bucket used by the notebook. |
| **01-2 – Visualize collections** | Interface to view the fire collections of the network by country (Ecuador by default): mosaics, burned area and products. |
| **02-1 – Classification notebook** | Google Colab notebook. Clones the network repository [mapbiomas/brazil-fire](https://github.com/mapbiomas/brazil-fire), trains one TensorFlow model per region with the samples and classifies the burned area by year and region. Output: collection without mask (one image per region and year). |
| **03-1 – Land-cover mask and month** | Masks the burned pixels on classes where fire is not mapped (23 beaches and dunes, 24 urban infrastructure, 29 rocky outcrop, 30 mining, 31 aquaculture, 33 water, 34 glaciers) with the MapBiomas Ecuador land cover of the year, removes groups of 4 pixels or fewer, and gives each pixel the **month of the fire** (month of the lowest NBR in the fire mosaic). |
| **04-1 – Monthly and annual products** | From the masked collection: monthly burned area (month 1–12), annual burned area (1 = burned) and both combined with the land-cover class. |
| **04-2 – Frequency and accumulated** | Number of years burned and burned at least once, for every period that starts in the first year or ends in the last year, with and without the land-cover class. |
| **04-3 – Year of the last fire** | For each year, the year of the most recent fire. |
| **04-4 – Rasters for vectorization** | Exports one binary GeoTIFF per year to Google Drive, to turn into polygons with the network Colab notebook. |
| **04-5 – Scar ID and size** | From the polygons of each year: ID and area (ha) of each fire scar, one band per year. |

**Value encoding of the products:**

| Product | Value | Example |
|---|---|---|
| `monthly_burned` | month of the fire | `8` = August |
| `annual_burned` | 1 = burned | `1` |
| `monthly_burned_coverage` | month × 100 + land-cover class | `803` = August, class 3 (forest) |
| `annual_burned_coverage` | land-cover class of the burned pixel | `15` = pasture |
| `frequency_burned` | number of years burned in the period | `3` |
| `frequency_burned_coverage` | frequency × 100 + land-cover class | `315` = 3 years, class 15 |
| `year_last_fire` | year of the most recent fire | `2020` |

**03-1 in detail** (burned pixels of the classification):

```
on land-cover class 33 (water)         ->  masked
in a group of 3 connected pixels       ->  removed
otherwise                              ->  month of the lowest NBR (1-12)
```

**04-2 in detail** (pixel burned in 2015 and 2020, series 2013–2025):

```
fire_frequency_2013_2016 = 1    fire_frequency_2013_2025 = 2    fire_frequency_2018_2025 = 1
```

## 📂 Scripts

All assets are under `projects/mapbiomas-ecuador/assets/FIRE/COLLECTION1/`.

| Script | Input | Output |
|---|---|---|
| [`00-Tools/Legends.js`](00-Tools/Legends.js), [`00-Tools/Palettes.js`](00-Tools/Palettes.js) | – | Modules: legends and color palettes |
| [`01-1-Toolkit_samples_collection.js`](01-Toolkit-Collection-1/01-1-Toolkit_samples_collection.js) | Landsat mosaics, fire regions | `SAMPLES/` and Cloud Storage |
| [`01-2-Visualize-Collections-Fire.js`](01-Toolkit-Collection-1/01-2-Visualize-Collections-Fire.js) | Fire collections | – (viewer) |
| [`02-1-mapbiomas_fire_classification_v1_ecuador.ipynb`](02-classification/02-1-mapbiomas_fire_classification_v1_ecuador.ipynb) | Samples | `CLASSIFICATION_COLLECTIONS/collection1_fire_no_mask_v1` |
| [`03-1-Export-mask-lulc-and-pixel-date.js`](03-post-classifications/03-1-Export-mask-lulc-and-pixel-date.js) | Collection without mask, land cover, fire mosaics | `CLASSIFICATION_COLLECTIONS/collection1_fire_mask_v1` |
| [`04-1-burned-area-products-monthly-annual-coverage.js`](04-subproducts/04-1-burned-area-products-monthly-annual-coverage.js) | Masked collection, land cover | `FINAL_PRODUCTS/mapbiomas_ecuador_fire_collection1_{monthly_burned, annual_burned, monthly_burned_coverage, annual_burned_coverage}_v1` |
| [`04-2-burned-area-frequency-accumulated-coverage.js`](04-subproducts/04-2-burned-area-frequency-accumulated-coverage.js) | `annual_burned`, land cover | `FINAL_PRODUCTS/..._{frequency_burned, frequency_burned_coverage, accumulated_burned, accumulated_burned_coverage}_v1` |
| [`04-3-year-last-fire.js`](04-subproducts/04-3-year-last-fire.js) | `annual_burned` | `FINAL_PRODUCTS/..._year_last_fire_v1` |
| [`04-4-export-vectorization-annual-burned.js`](04-subproducts/04-4-export-vectorization-annual-burned.js) | `annual_burned` | Google Drive, one GeoTIFF per year |
| [`04-5-export-annual-burned-id-and-size-by-year.js`](04-subproducts/04-5-export-annual-burned-id-and-size-by-year.js) | Fire scar polygons per year | `FINAL_PRODUCTS/..._{annual_burned_id, annual_burned_area_ha}_v1` |

The land cover is the MapBiomas Ecuador Collection 3 map (1985–2024); 2025 uses the class of 2024.

## 🚀 How to use

1. Sign in to the [GEE Code Editor](https://code.earthengine.google.com/) and to [Google Colab](https://colab.research.google.com/).
2. Collect samples with the toolkit (01-1) for each fire region and year.
3. Open the notebook (02-1) in Colab and run the cells in order: authentication, training and classification.
4. Run 03-1 to mask and add the month. Use `regions` and `years` in `PARAMS` to export a few images at a time: each image is a separate task.
5. Run 04-1, then 04-2, 04-3 and 04-4; vectorize the rasters of 04-4 and run 04-5.

## 🧰 Requirements

- A [Google Earth Engine](https://earthengine.google.com/) account with access to the project `mapbiomas-ecuador`.
- Google Colab and access to the Cloud Storage bucket `mapbiomas-fire` (02-1).
- Code Editor modules of the network: `users/mapbiomasworkspace1/mapbiomas-fire:00_Tools/` (Legends, Palettes) and `users/mapbiomas/modules:Palettes.js`.
- Input assets: Landsat fire mosaics (`projects/mapbiomas-mosaics/assets/LANDSAT/FIRE/mosaics-countries`), fire regions, MapBiomas Ecuador land cover.

## 👥 Authors

- MapBiomas Ecuador team (EcoCiencia)
- MapBiomas Fire network – IPAM (Instituto de Pesquisa Ambiental da Amazônia): Wallace Silva, Vera Laísa Arruda, Dhemerson Conciani

### Contact and more information

This initiative is part of the MapBiomas Network, coordinated by MapBiomas Ecuador. More information at [ecuador.mapbiomas.org](https://ecuador.mapbiomas.org/).
