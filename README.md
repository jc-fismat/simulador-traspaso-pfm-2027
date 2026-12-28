# Simulador PFM — Plan 2027

Sitio estático HTML5, CSS y JavaScript compatible con GitHub Pages. No contiene registros reales ni claves. El ejemplo es ficticio. Las homologaciones declaradas se basan en la tabla del Plan 2027 (Decreto 442/2026). Las equivalencias no están aprobadas.

## Publicación segura

1. Subir **solo los archivos de este directorio** a GitHub. No subir nóminas, PDF académicos, paquetes individuales ni claves de acceso.
2. GitHub > Settings > Pages > Deploy from a branch > main, /(root). Se requiere HTTPS para Web Crypto.
3. Jefatura entrega a cada estudiante **solo su archivo cifrado personal** y su código por un canal institucional autorizado. No compartir el ZIP completo ni el control de códigos.
4. El estudiante introduce RUT y código, selecciona su ficha cifrada y consulta la malla. No hay base pública: el archivo se descifra localmente, sin transferir datos ni guardarlos en el navegador. Para acceso en línea sin archivo individual, se requiere backend autorizado, autenticación institucional y control de acceso por estudiante.

AES-256-GCM con nonce y salt aleatorios; HKDF-SHA256 derivada del RUT normalizado y un código aleatorio de 144 bits. El RUT solo no permite descifrar. Se comprueba autenticidad y versión de reglas. No añadir analítica ni scripts externos. Si cambia la matriz, regenerar los paquetes.

Verde: homologación oficial simulada. Amarillo: equivalencia potencial, nunca aprobación oficial. Morado: requiere validar el código, plan, evidencia o no se recomienda directa. Gris: pendiente. El plan 2017v1 no está expresamente incluido en la tabla de homologación oficial y requiere validar su aplicabilidad. El avance es orientativo, no confirma oferta, cupos, prerrequisitos ni egreso.

## Identidad visual

Paleta principal del [Manual de Normas Gráficas de la UTA (2017), p. 14](https://www.uta.cl/wp-content/uploads/2018/12/Manual-Normas-Graficas_UTA2017.pdf): azul oscuro #22213F, azul #678FCA, amarillo #DEB01F. El escudo de la carrera corresponde al original facilitado por Jefatura. Los colores de los estados de avance tienen una función semántica y son independientes de la identidad corporativa.
