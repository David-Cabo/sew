
import xml.etree.ElementTree as ET


class Xml2Altimetria:

    def __init__(self):
        self.ns = {"u": "http://www.uniovi.es"}
        self.ancho = 1000
        self.alto = 500
        self.margen = 60

    def ejecutar(self):
        # Leer el XML
        arbol = ET.parse("etapaEsquema.xml")
        raiz = arbol.getroot()

        # Obtener la longitud total de la etapa mediante XPath
        longitud = float(
            raiz.findtext("u:longitud-etapa", namespaces=self.ns)
        )

        # Obtener distancia y altitud de todos los puntos mediante XPath
        datos = []

        for punto in raiz.findall("u:puntos/u:punto", self.ns):
            distancia = float(
                punto.findtext("u:distancia", namespaces=self.ns)
            )
            altitud = float(
                punto.findtext("u:altitud", namespaces=self.ns)
            )
            datos.append((distancia, altitud))

        # Incluir salida y meta
        salida = raiz.find("u:salida", self.ns)
        meta = raiz.find("u:meta", self.ns)

        altitud_salida = float(
            salida.findtext("u:altitud", namespaces=self.ns)
        )
        altitud_meta = float(
            meta.findtext("u:altitud", namespaces=self.ns)
        )

        datos = [(0, altitud_salida)] + datos + [
            (longitud, altitud_meta)
        ]

        # Ordenar por distancia
        datos.sort(key=lambda dato: dato[0])

        # Calcular escala vertical
        altitud_min = 0     #min(alt for dist, alt in datos)
        altitud_max = 800   #max(alt for dist, alt in datos)

        if altitud_min == altitud_max:
            altitud_max += 1

        # Convertir distancia y altitud a coordenadas SVG
        def x(distancia):
            return self.margen + distancia / longitud * (
                self.ancho - 2 * self.margen
            )

        def y(altitud):
            return self.alto - self.margen - (
                (altitud - altitud_min) /
                (altitud_max - altitud_min)
            ) * (self.alto - 2 * self.margen)

        puntos = [
            (x(dist), y(alt))
            for dist, alt in datos
        ]

        # Crear el documento SVG
        svg = ET.Element(
            "svg",
            {
                "xmlns": "http://www.w3.org/2000/svg",
                "width": "640",
                "height": str(int(self.alto * 640 / self.ancho)),
                "viewBox": f"0 0 {self.ancho} {self.alto}"
            }
        )

        ET.SubElement(svg, "rect", {
            "width": str(self.ancho), "height": str(self.alto), "fill": "white"
        })
        ET.SubElement(svg, "desc").text = (
            "Perfil de altitud con hitos rojos etiquetados con distancia desde la salida "
            "y altitud, y puntos intermedios azules seleccionados cada 20 km aproximadamente. "
            "Datos de etapaEsquema.xml."
        )

        # Título
        titulo = ET.SubElement(
            svg, "text",
            {
                "x": str(self.ancho / 2),
                "y": "25",
                "text-anchor": "middle",
                "font-size": "22"
            }
        )
        titulo.text = "Altimetría de la etapa"

        # Ejes
        ET.SubElement(
            svg, "line",
            {
                "x1": str(self.margen),
                "y1": str(self.alto - self.margen),
                "x2": str(self.ancho - self.margen),
                "y2": str(self.alto - self.margen),
                "stroke": "black"
            }
        )

        ET.SubElement(
            svg, "line",
            {
                "x1": str(self.margen),
                "y1": str(self.margen),
                "x2": str(self.margen),
                "y2": str(self.alto - self.margen),
                "stroke": "black"
            }
        )

        # Marcas del eje horizontal: cada 20 km
        for distancia in range(0, int(longitud) + 1, 20):
            px = x(distancia)

            ET.SubElement(
                svg, "line",
                {
                    "x1": str(px),
                    "y1": str(self.alto - self.margen),
                    "x2": str(px),
                    "y2": str(self.alto - self.margen + 5),
                    "stroke": "black"
                }
            )

            texto = ET.SubElement(
                svg, "text",
                {
                    "x": str(px),
                    "y": str(self.alto - self.margen + 22),
                    "text-anchor": "middle",
                    "font-size": "14"
                }
            )
            texto.text = str(distancia)

        # Marcas del eje vertical: cada 100 metros
        inicio = (int(altitud_min) // 100) * 100
        fin = int(altitud_max) + 1

        for altitud in range(inicio, fin + 1, 100):
            py = y(altitud)

            ET.SubElement(
                svg, "line",
                {
                    "x1": str(self.margen),
                    "y1": str(py),
                    "x2": str(self.ancho - self.margen),
                    "y2": str(py),
                    "stroke": "#dddddd"
                }
            )

            texto = ET.SubElement(
                svg, "text",
                {
                    "x": str(self.margen - 8),
                    "y": str(py + 4),
                    "text-anchor": "end",
                    "font-size": "14"
                }
            )
            texto.text = str(altitud)

        # Polilínea cerrada para rellenar el perfil
        coordenadas = " ".join(
            f"{px},{py}" for px, py in puntos
        )

        suelo = (
            f"{puntos[0][0]},{self.alto - self.margen} "
            + coordenadas
            + f" {puntos[-1][0]},{self.alto - self.margen}"
        )

        ET.SubElement(
            svg, "polygon",
            {
                "points": suelo,
                "fill": "#c8dca8",
                "stroke": "none"
            }
        )

        ET.SubElement(
            svg, "polyline",
            {
                "points": coordenadas,
                "fill": "none",
                "stroke": "#416b32",
                "stroke-width": "2"
            }
        )

        # Seleccionar puntos reales del XML cercanos a cada intervalo de 20 km.
        intermedios = ET.SubElement(svg, "g", {"id": "puntos-intermedios"})
        puntos_xml = datos[1:-1]
        distancias_hitos = [float(hito.findtext("u:distancia", namespaces=self.ns))
                            for hito in raiz.findall("u:hitos/*", self.ns)]
        for objetivo in range(20, int(longitud), 20):
            distancia, altitud = min(puntos_xml, key=lambda dato: abs(dato[0] - objetivo))
            px, py = x(distancia), y(altitud)
            # Separar las etiquetas de los hitos próximos y mantenerlas sobre el perfil.
            etiqueta_y = 120 if any(abs(distancia - hito) < 12 for hito in distancias_hitos) else min(280, py - 55)
            ET.SubElement(intermedios, "line", {
                "x1": f"{px:.3f}", "y1": f"{py:.3f}",
                "x2": f"{px:.3f}", "y2": f"{etiqueta_y + 26:.3f}",
                "stroke": "#002244", "stroke-width": "1"
            })
            punto = ET.SubElement(intermedios, "circle", {
                "cx": f"{x(distancia):.3f}", "cy": f"{y(altitud):.3f}",
                "r": "3.5", "fill": "#002244", "stroke": "white", "stroke-width": "1"
            })
            ET.SubElement(punto, "title").text = f"Punto intermedio: {distancia:g} km; {altitud:g} m"
            etiqueta = ET.SubElement(intermedios, "text", {
                "x": f"{px:.3f}", "y": f"{etiqueta_y:.3f}",
                "text-anchor": "middle", "font-size": "18", "fill": "#002244",
                "stroke": "white", "stroke-width": "3", "paint-order": "stroke fill"
            })
            for indice, contenido in enumerate([f"{distancia:g} km", f"{altitud:g} m"]):
                ET.SubElement(etiqueta, "tspan", {
                    "x": f"{px:.3f}", "dy": "0" if indice == 0 else "22"
                }).text = contenido

        # Hitos y extremos con las distancias y altitudes originales, sin interpolar.
        hitos = [("Salida: " + raiz.findtext("u:nombre-salida", namespaces=self.ns), 0, altitud_salida)]
        for hito in raiz.findall("u:hitos/*", self.ns):
            tipo = hito.tag.split("}")[-1]
            nombre = "Puerto (" + hito.get("categoria", "") + ")" if tipo == "puerto" else "Sprint"
            hitos.append((nombre,
                          float(hito.findtext("u:distancia", namespaces=self.ns)),
                          float(hito.findtext("u:altitud", namespaces=self.ns))))
        hitos.append(("Meta: " + raiz.findtext("u:nombre-meta", namespaces=self.ns), longitud, altitud_meta))
        grupo_hitos = ET.SubElement(svg, "g", {"id": "hitos"})
        for nombre, distancia, altitud in sorted(hitos, key=lambda hito: hito[1]):
            px, py = x(distancia), y(altitud)
            ancla = "start" if distancia == 0 else "end" if distancia == longitud else "middle"
            etiqueta_x = px + 12 if distancia == 0 else px - 12 if distancia == longitud else px
            etiqueta_y = max(80, py - 95)
            grupo = ET.SubElement(grupo_hitos, "g")
            ET.SubElement(grupo, "title").text = f"{nombre}: {distancia:g} km; {altitud:g} m"
            ET.SubElement(grupo, "line", {
                "x1": f"{px:.3f}", "y1": f"{py:.3f}",
                "x2": f"{etiqueta_x:.3f}", "y2": f"{etiqueta_y + 48:.3f}",
                "stroke": "#a80000", "stroke-width": "1"
            })
            ET.SubElement(grupo, "circle", {
                "cx": f"{px:.3f}", "cy": f"{py:.3f}", "r": "5",
                "fill": "#a80000", "stroke": "white", "stroke-width": "1.5"
            })
            etiqueta = ET.SubElement(grupo, "text", {
                "x": f"{etiqueta_x:.3f}", "y": f"{etiqueta_y:.3f}",
                "text-anchor": ancla, "font-size": "18", "fill": "#002244",
                "stroke": "white", "stroke-width": "3", "paint-order": "stroke fill"
            })
            for indice, contenido in enumerate([nombre, f"{distancia:g} km", f"{altitud:g} m"]):
                ET.SubElement(etiqueta, "tspan", {
                    "x": f"{etiqueta_x:.3f}", "dy": "0" if indice == 0 else "22"
                }).text = contenido

        leyenda = ET.SubElement(svg, "text", {
            "x": "500", "y": "46", "text-anchor": "middle", "font-size": "15", "fill": "#002244"
        })
        leyenda.text = "Rojo: salida, hitos y meta · Azul: puntos intermedios (~20 km)"

        # Etiquetas de los ejes
        texto_x = ET.SubElement(
            svg, "text",
            {
                "x": str(self.ancho / 2),
                "y": str(self.alto - 10),
                "text-anchor": "middle",
                "font-size": "16"
            }
        )
        texto_x.text = "Distancia (km)"

        texto_y = ET.SubElement(
            svg, "text",
            {
                "x": "15",
                "y": str(self.alto / 2),
                "transform": f"rotate(-90 15 {self.alto / 2})",
                "text-anchor": "middle",
                "font-size": "16"
            }
        )
        texto_y.text = "Altitud (m)"

        # Guardar el SVG
        ET.indent(svg, space="  ")
        ET.ElementTree(svg).write(
            "altimetria.svg",
            encoding="UTF-8",
            xml_declaration=True
        )

        print("Archivo altimetria.svg generado correctamente.")


if __name__ == "__main__":
    Xml2Altimetria().ejecutar()
