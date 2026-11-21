// Exporta as cicatrizes mensais de fogo do MapBiomas (Monitor do Fogo) para
// a região de Roraima, um arquivo por ano, para a pasta MAPBIOMAS-EXPORT do
// Google Drive.
//
// Onde rodar: Code Editor do Google Earth Engine (code.earthengine.google.com).
// Depois de clicar em Run, abrir a aba Tasks e clicar em RUN em cada tarefa.
//
// Cada pixel do arquivo guarda, em bits, os meses em que queimou naquele ano:
// bit 0 = janeiro, bit 1 = fevereiro, ..., bit 11 = dezembro. Zero = não
// queimou. Assim um pixel que queimou em fevereiro e em novembro vale
// 2 + 1024 = 1026.
//
// Fonte: Projeto MapBiomas, Monitor do Fogo, a partir de mosaicos mensais do
// Sentinel-2. Os identificadores das imagens são "brazil-AAAA-M".

var col = ee.ImageCollection(
  'projects/mapbiomas-public/assets/brazil/fire/monitor/mapbiomas_fire_monthly_burned_v1'
);
var rr = ee.Geometry.Rectangle([-64.9, -1.7, -58.8, 5.4], null, false);

print('imagens', col.size());
print('primeira', col.first());
print('ids', col.aggregate_array('system:index'));

[2020, 2021, 2022, 2023, 2024, 2025, 2026].forEach(function (ano) {
  var meses = ee.List.sequence(1, 12).map(function (m) {
    m = ee.Number(m).int();
    var id = ee.String('brazil-').cat(ee.Number(ano).format('%d')).cat('-').cat(m.format('%d'));
    var img = col.filter(ee.Filter.eq('system:index', id));
    return ee.Image(
      ee.Algorithms.If(
        img.size().gt(0),
        ee.Image(img.first())
          .select([0])
          .unmask(0)
          .gt(0)
          .multiply(ee.Number(2).pow(m.subtract(1)))
          .toUint16(),
        ee.Image(0).toUint16()
      )
    ).rename('meses');
  });
  var bits = ee.ImageCollection.fromImages(meses).sum().toUint16();

  Export.image.toDrive({
    image: bits.clip(rr),
    description: 'propaga_fogo_mensal_rr_' + ano,
    folder: 'MAPBIOMAS-EXPORT',
    fileNamePrefix: 'mapbiomas_fogo_meses_rr_' + ano,
    region: rr,
    scale: 30,
    maxPixels: 1e10,
    fileFormat: 'GeoTIFF',
  });
});
