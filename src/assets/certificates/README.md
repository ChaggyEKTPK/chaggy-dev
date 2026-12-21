# Capturas de certificados

Las tarjetas de `/sobre-mi` y `/en/about` cargan estas imágenes si existen. El
código las descubre con `import.meta.glob`, así que basta con añadir los archivos
con el nombre exacto; no hay que tocar componentes.

Nombres esperados (PNG, tema claro, unos 1600 px de ancho):

- `responsive-web-design.png`
- `javascript-algorithms.png`
- `scientific-computing-python.png`
- `relational-databases.png`
- `aws-cloud-practitioner-essentials.png` (badge oficial de Credly: AWS Certified Cloud Practitioner)

Si falta una imagen, la tarjeta se muestra igualmente con el nombre, la fecha y
el enlace de verificación; no aparece una imagen rota.

El PDF del CV se guarda aparte, en `public/cv/diego-aguilar-cv.pdf`. El enlace de
descarga de `/cv` se activa automáticamente cuando el archivo existe.
