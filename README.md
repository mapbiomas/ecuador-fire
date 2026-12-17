<p align="center">
  <img src="https://github.com/user-attachments/assets/da7fdaf6-597c-481a-a477-dcc8f228b86f" width="220" style="margin-right: 20px;"/>
  <img src="https://github.com/user-attachments/assets/52c8495f-1446-4b26-9025-f2393127f6e5" width="220"/>
</p>

# 🔥 MapBiomas Fire Ecuador

Google Earth Engine scripts and notebooks used by **MapBiomas Ecuador** ([EcoCiencia](https://www.ecociencia.org/)) to map **burned area** (fire scars) in Ecuador, month by month, from Landsat imagery.

The method is the one of the **MapBiomas Fire network**, developed by [IPAM](https://ipam.org.br/) and shared by the countries of the network: burned area is classified with deep learning models (TensorFlow) trained with samples collected by each country, and then turned into annual and monthly products, fire frequency, accumulated burned area and year of the last fire.

## 🗂️ Collections

| Collection | Folder | Period | Status |
|---|---|---|---|
| Collection 1 | [`fire-landsat-30m/collection-1/`](fire-landsat-30m/collection-1/) | 2013–2025 | Published – see its [README](fire-landsat-30m/collection-1/README.md) |

## 🔁 Method

```mermaid
flowchart LR
    A["Samples<br/>(toolkit)"] --> B["Training and<br/>classification<br/>(Colab)"]
    B --> C["Land-cover mask<br/>+ month"]
    C --> D(["Burned area<br/>products"])
```

## 📂 Repository structure

```
ecuador-fire/
├── readme.md                          # This page
└── fire-landsat-30m/
    └── collection-1/
        ├── README.md                  # Detailed description of each step
        ├── 00-Tools/                  # Legends and palettes (modules)
        ├── 01-Toolkit-Collection-1/   # Sample collection and viewer
        ├── 02-classification/         # Classification notebook (Colab)
        ├── 03-post-classifications/   # Land-cover mask and month of the fire
        └── 04-subproducts/            # Annual, monthly, frequency, last fire, scars
```

## 🔗 Related

- MapBiomas Fire network code: [mapbiomas/brazil-fire](https://github.com/mapbiomas/brazil-fire).
- MapBiomas Ecuador land-cover and land-use scripts (general map): `ecuador-lulc` repository.
- MapBiomas Ecuador platform: [ecuador.mapbiomas.org](https://ecuador.mapbiomas.org/).

## 👥 Authors

MapBiomas Ecuador team (EcoCiencia), with the MapBiomas Fire network – IPAM.

### Contact and more information

This initiative is part of the MapBiomas Network, coordinated by MapBiomas Ecuador. More information at [ecuador.mapbiomas.org](https://ecuador.mapbiomas.org/).
