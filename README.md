# Jamaica mosquito nowcast

**Experimental: do not rely on these estimates yet.** They come from a single smart trap, at its current place near
Spanish Town since 27 November 2026, and the weather, and they have not been checked against other data.

Daily estimates of the activity of *Aedes* mosquitoes near Spanish Town, Jamaica. The site,
[labs.mosquitoalert.com/jamaica-nowcast](https://labs.mosquitoalert.com/jamaica-nowcast/), shows them as charts. This
repository holds the site's code; every estimate it has published is in
[Mosquito-Alert/jamaica-nowcast-data](https://github.com/Mosquito-Alert/jamaica-nowcast-data), with a description of
each file and of how the estimates are made. The site is a preview: it is still being built, and its pages and
wording may change.

The estimates adapt the smart-trap model of the article *Nowcasting, Hindcasting, and Forecasting Urban Vector
Mosquitoes for Public Health Decision-Making* (Palmer et al., submitted), developed for Barcelona, to one trap with
weeks of counts, fitted again every morning with the ERA5-Land weather record of Spanish Town.

## Licence

The site's own code is under the GNU General Public License v3.0 (`LICENSE`); the data, in
[Mosquito-Alert/jamaica-nowcast-data](https://github.com/Mosquito-Alert/jamaica-nowcast-data), are under the
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) licence. The
libraries in `assets/vendor/` keep their own licences (the files beside them): d3 and Observable Plot (ISC), Leaflet
(BSD 2-Clause).

## How to cite

Palmer JRB, Eritja R, Sanpera-Calbet I, Montalvo T, Encarnação J, Michaelakis A, Molina I, Bartumeus F.
Nowcasting, Hindcasting, and Forecasting Urban Vector Mosquitoes for Public Health Decision-Making. Submitted.
Code: [doi:10.5281/zenodo.24609858](https://doi.org/10.5281/zenodo.24609858).

## Funding

This project has received funding from the European Research Council (ERC) under the European Union’s Horizon 2020
research and innovation programme (Grant agreement No. 853271), and from the European Union's Horizon Europe
programme (E4Warning, 101086640). The content of this website represents the views of the author only and is his
sole responsibility. The European Commission does not accept any responsibility for the use that may be made of the
information it contains.
