
import xml.etree.ElementTree as ET


class Xml2Kml:

    def __init__(self):
        self.ns = {"u": "http://www.uniovi.es"}
        self.kml_ns = "http://www.opengis.net/kml/2.2"

    def ejecutar(self):
        # Leer el XML
        arbol = ET.parse("etapaEsquema.xml")
        raiz = arbol.getroot()

        # Crear el documento KML
        ET.register_namespace("", self.kml_ns)
        kml = ET.Element(f"{{{self.kml_ns}}}kml")
        doc = ET.SubElement(kml, f"{{{self.kml_ns}}}Document")

        ET.SubElement(doc, f"{{{self.kml_ns}}}name").text = (
            raiz.findtext("u:nombre-etapa", namespaces=self.ns)
        )

        # Estilos: los colores KML están en formato AABBGGRR
        colores = {
            "salidaMeta": "ff0000ff",  # Rojo
            "puerto": "ff00ff00",      # Verde
            "sprint": "ffff0000",      # Azul
            "anonimo": "ff00ffff"      # Amarillo
        }

        for nombre, color in colores.items():
            estilo = ET.SubElement(
                doc, f"{{{self.kml_ns}}}Style", id=nombre
            )
            icono = ET.SubElement(
                estilo, f"{{{self.kml_ns}}}IconStyle"
            )
            ET.SubElement(
                icono, f"{{{self.kml_ns}}}color"
            ).text = color

        # Añadir puntos al KML
        def agregar_punto(nombre, elemento, estilo):
            lon = elemento.findtext("u:longitud", namespaces=self.ns)
            lat = elemento.findtext("u:latitud", namespaces=self.ns)
            alt = elemento.findtext("u:altitud", namespaces=self.ns)

            marca = ET.SubElement(
                doc, f"{{{self.kml_ns}}}Placemark"
            )
            ET.SubElement(
                marca, f"{{{self.kml_ns}}}name"
            ).text = nombre
            ET.SubElement(
                marca, f"{{{self.kml_ns}}}styleUrl"
            ).text = "#" + estilo

            punto = ET.SubElement(
                marca, f"{{{self.kml_ns}}}Point"
            )
            ET.SubElement(
                punto, f"{{{self.kml_ns}}}coordinates"
            ).text = f"{lon},{lat},{alt}"

        agregar_punto(
            "Salida", raiz.find("u:salida", self.ns), "salidaMeta"
        )
        agregar_punto(
            "Meta", raiz.find("u:meta", self.ns), "salidaMeta"
        )

        for puerto in raiz.findall("u:hitos/u:puerto", self.ns):
            agregar_punto("Puerto de montaña", puerto, "puerto")

        for sprint in raiz.findall("u:hitos/u:sprint", self.ns):
            agregar_punto("Sprint intermedio", sprint, "sprint")

        # Seleccionar como máximo 25 puntos anónimos
        puntos = raiz.findall("u:puntos/u:punto", self.ns)

        if len(puntos) > 25:
            indices = [
                round(i * (len(puntos) - 1) / 24)
                for i in range(25)
            ]
            puntos_mostrados = [puntos[i] for i in indices]
            puntos_mostrados.pop(0)
            puntos_mostrados.pop()
        else:
            puntos_mostrados = puntos

        for i, punto in enumerate(puntos_mostrados, 1):
            agregar_punto(f"Punto {i}", punto, "anonimo")

        # Dibujar el recorrido utilizando las altitudes del XML
        linea = ET.SubElement(doc, f"{{{self.kml_ns}}}Placemark")
        ET.SubElement(linea, f"{{{self.kml_ns}}}name").text = "Recorrido"

        estilo_linea = ET.SubElement(
            doc, f"{{{self.kml_ns}}}Style", id="linea"
        )
        ls = ET.SubElement(estilo_linea, f"{{{self.kml_ns}}}LineStyle")
        ET.SubElement(ls, f"{{{self.kml_ns}}}color").text = "ff0000ff"
        ET.SubElement(ls, f"{{{self.kml_ns}}}width").text = "4"

        ET.SubElement(
            linea, f"{{{self.kml_ns}}}styleUrl"
        ).text = "#linea"

        geometria = ET.SubElement(
            linea, f"{{{self.kml_ns}}}LineString"
        )
        ET.SubElement(
            geometria, f"{{{self.kml_ns}}}altitudeMode"
        ).text = "absolute"

        coordenadas = []

        salida = raiz.find("u:salida", self.ns)
        meta = raiz.find("u:meta", self.ns)

        for elemento in [salida] + puntos + [meta]:
            lon = elemento.findtext("u:longitud", namespaces=self.ns)
            lat = elemento.findtext("u:latitud", namespaces=self.ns)
            alt = elemento.findtext("u:altitud", namespaces=self.ns)
            coordenadas.append(f"{lon},{lat},{alt}")

        ET.SubElement(
            geometria, f"{{{self.kml_ns}}}coordinates"
        ).text = " ".join(coordenadas)

        # Guardar el KML
        ET.indent(kml, space="  ")
        ET.ElementTree(kml).write(
            "etapa.kml", encoding="UTF-8", xml_declaration=True
        )

        print("Archivo etapa.kml generado correctamente.")


if __name__ == "__main__":
    Xml2Kml().ejecutar()
