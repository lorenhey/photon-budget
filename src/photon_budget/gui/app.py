"""Interfaz local en Streamlit para photon-budget (bilingüe ES / EN).
/ Local Streamlit GUI for photon-budget (bilingual ES / EN)."""

import os
import streamlit as st

from photon_budget.models.config import load_config
from photon_budget.core.calculator import Calculator

st.set_page_config(
    page_title="photon-budget — Presupuesto fotónico / Photon Budget",
    layout="wide",
)

TEXTS = {
    "ES": {
        "title": "photon-budget — Calculadora de presupuesto fotónico",
        "subtitle": "Motor transparente de contabilidad fotónica y cálculo de SNR en CCD/CMOS.",
        "sidebar_header": "Cargar configuración",
        "uploader": "Subí tu archivo observation.yaml",
        "peak_pixel": "Píxel pico (e-)",
        "saturation": "Saturación",
        "yes": "SÍ",
        "no": "NO",
        "ledger_header": "Libro mayor de electrones",
        "metric_col": "Métrica",
        "value_col": "Valor",
        "metrics": [
            "Electrones de fuente",
            "Electrones de cielo",
            "Electrones de corriente oscura",
            "Varianza de lectura",
            "Varianza total",
        ],
        "noise_header": "Análisis de ruido (fracciones de varianza)",
        "noise_col": "Fuente de ruido",
        "share_col": "Proporción de varianza",
        "noise_labels": [
            "Ruido de disparo de fuente",
            "Ruido de fondo de cielo",
            "Ruido de corriente oscura",
            "Ruido de lectura",
        ],
        "error": "Error procesando la configuración",
        "info": "Cargá un archivo YAML en la barra lateral para ver los resultados.",
        "no_file": "### ¿No tenés un archivo? Creá uno desde la CLI:",
    },
    "EN": {
        "title": "photon-budget — Photon Budget Calculator",
        "subtitle": "Transparent photon-accounting and CCD/CMOS SNR calculation engine.",
        "sidebar_header": "Load configuration",
        "uploader": "Upload your observation.yaml",
        "peak_pixel": "Peak Pixel (e-)",
        "saturation": "Saturation",
        "yes": "YES",
        "no": "NO",
        "ledger_header": "Electron Ledger",
        "metric_col": "Metric",
        "value_col": "Value",
        "metrics": [
            "Source Electrons",
            "Sky Electrons",
            "Dark Electrons",
            "Read Variance",
            "Total Variance",
        ],
        "noise_header": "Noise Autopsy (Variance Fractions)",
        "noise_col": "Noise Source",
        "share_col": "Variance Share",
        "noise_labels": [
            "Source Shot Noise",
            "Sky Shot Noise",
            "Dark Shot Noise",
            "Read Noise",
        ],
        "error": "Error processing configuration",
        "info": "Upload a YAML file in the sidebar to view the results.",
        "no_file": "### Don't have a file? Create one from the CLI:",
    },
}

lang = st.sidebar.radio("Idioma / Language", ["ES", "EN"], index=0, horizontal=True)
t = TEXTS[lang]

st.title(t["title"])
st.markdown(t["subtitle"])

st.sidebar.header(t["sidebar_header"])
uploaded_file = st.sidebar.file_uploader(t["uploader"], type=["yaml", "yml"])


def run_calculation(yaml_str: str):
    with open("temp_gui_config.yaml", "w", encoding="utf-8") as f:
        f.write(yaml_str)

    try:
        config = load_config("temp_gui_config.yaml")
        calc = Calculator(config)
        res = calc.run_ledger()

        col1, col2, col3 = st.columns(3)
        col1.metric("SNR", f"{res.snr:.2f}")
        col2.metric(t["peak_pixel"], f"{res.peak_pixel_electrons:.1f}")
        col3.metric(t["saturation"], t["yes"] if res.is_saturated else t["no"])

        st.subheader(t["ledger_header"])
        data = {
            t["metric_col"]: t["metrics"],
            t["value_col"]: [
                f"{res.extracted_source_electrons:,.1f}",
                f"{res.extracted_sky_electrons:,.1f}",
                f"{res.extracted_dark_electrons:,.1f}",
                f"{res.read_variance:,.1f}",
                f"{res.total_variance:,.1f}",
            ],
        }
        st.table(data)

        st.subheader(t["noise_header"])
        tot = res.total_variance if res.total_variance > 0 else 1.0
        noise_data = {
            t["noise_col"]: t["noise_labels"],
            t["share_col"]: [
                f"{res.source_variance / tot * 100:.1f}%",
                f"{res.sky_variance / tot * 100:.1f}%",
                f"{res.dark_variance / tot * 100:.1f}%",
                f"{res.read_variance / tot * 100:.1f}%",
            ],
        }
        st.table(noise_data)

    except Exception as e:
        st.error(f"{t['error']}: {e}")
    finally:
        if os.path.exists("temp_gui_config.yaml"):
            os.remove("temp_gui_config.yaml")


if uploaded_file is not None:
    yaml_content = uploaded_file.getvalue().decode("utf-8")
    run_calculation(yaml_content)
else:
    st.info(t["info"])
    st.markdown(t["no_file"])
    st.code("photon-budget demo", language="bash")
