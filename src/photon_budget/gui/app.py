import streamlit as st
import yaml
import os
import io
from pathlib import Path

from photon_budget.models.config import load_config
from photon_budget.core.calculator import Calculator

st.set_page_config(page_title="Photon Budget Engine", layout="wide")

st.title("🔭 Photon Budget Calculator")
st.markdown("Un motor transparente de contabilidad fotónica.")

st.sidebar.header("Cargar Configuración")
uploaded_file = st.sidebar.file_uploader("Subí tu observation.yaml", type=["yaml", "yml"])

def run_calculation(yaml_str: str):
    # Save temporarily
    with open("temp_gui_config.yaml", "w") as f:
        f.write(yaml_str)
    
    try:
        config = load_config("temp_gui_config.yaml")
        calc = Calculator(config)
        res = calc.run_ledger()
        
        col1, col2, col3 = st.columns(3)
        col1.metric("SNR", f"{res.snr:.2f}")
        col2.metric("Peak Pixel (e-)", f"{res.peak_pixel_electrons:.1f}")
        col3.metric("Saturación", "SÍ" if res.is_saturated else "NO")
        
        st.subheader("Ledger de Electrones")
        
        data = {
            "Métrica": ["Source Electrons", "Sky Electrons", "Dark Electrons", "Read Variance", "Total Variance"],
            "Valor": [
                f"{res.extracted_source_electrons:,.1f}",
                f"{res.extracted_sky_electrons:,.1f}",
                f"{res.extracted_dark_electrons:,.1f}",
                f"{res.read_variance:,.1f}",
                f"{res.total_variance:,.1f}"
            ]
        }
        st.table(data)
        
        st.subheader("Análisis de Ruido (Autopsia)")
        noise_data = {
            "Fuente de Ruido": ["Source Shot Noise", "Sky Shot Noise", "Dark Shot Noise", "Read Noise"],
            "Proporción de Varianza": [
                f"{res.source_variance_fraction*100:.1f}%",
                f"{res.sky_variance_fraction*100:.1f}%",
                f"{res.dark_variance_fraction*100:.1f}%",
                f"{res.read_variance_fraction*100:.1f}%"
            ]
        }
        st.table(noise_data)
        
    except Exception as e:
        st.error(f"Error procesando la configuración: {e}")
    finally:
        if os.path.exists("temp_gui_config.yaml"):
            os.remove("temp_gui_config.yaml")


if uploaded_file is not None:
    yaml_content = uploaded_file.getvalue().decode("utf-8")
    run_calculation(yaml_content)
else:
    st.info("👈 Cargá un archivo YAML en la barra lateral para ver los resultados.")
    
    st.markdown("### ¿No tenés un archivo? Creá uno desde la CLI:")
    st.code("photon-budget demo", language="bash")
