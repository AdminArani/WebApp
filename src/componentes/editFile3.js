import config from '../config';
import axios from 'axios';
import { useContext, useEffect, useState } from 'react';
import { AppContext } from '../App';
import { Alert, Button, Typography, Box, Grid } from "@mui/material";
import logoArani from '../images/reciboluz.jpeg';

//Editar archivo 3
function FormEditFile3({
  cerrar,
  actualizarPerfil,
  onDocumentUploaded,
  onUploadingChange,
  reiniciarpantalla,
  usuarioFiles
}) {
  const gContext = useContext(AppContext);
  const [imageFiles3, set_imageFiles3] = useState(false);
  useEffect(() => {
    const recibo = usuarioFiles.find(e => e.type === "21");
    set_imageFiles3(recibo?.dir ? `${config.apiUrl}${recibo.dir}` : false);

    // eslint-disable-next-line
  }, [usuarioFiles]);
  const [cargandoArchivo3, set_cargandoArchivo3] = useState(false);
  const [subidoArchivo3, set_subidoArchivo3] = useState(false);
  const [imagendata3, set_imagendata3] = useState(false);
  const [errorArchivo3, set_errorArchivo3] = useState('');
  async function enviarArchivo3(e) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file3', file);
    formData.append('sid', gContext.logeado?.token);
    set_cargandoArchivo3(true);
    set_errorArchivo3('');
    onUploadingChange(true);
    try {
      const response = await axios.post(`${config.apiUrl}/api/app/putProfileFile.php`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (response.data?.status !== 'OK') {
        throw new Error(response.data?.payload?.message || 'El servidor no confirmó la carga del recibo.');
      }

      set_imagendata3(URL.createObjectURL(file));
      set_subidoArchivo3(true);
      onDocumentUploaded();
      try {
        await actualizarPerfil();
      } catch {
        set_errorArchivo3('El recibo se subió, pero no se pudo actualizar la vista del perfil. Cierra y vuelve a abrir el recibo para confirmar.');
      }
    } catch (error) {
      set_errorArchivo3(error.response?.data?.payload?.message || error.message || 'No se pudo subir el recibo. Inténtalo nuevamente.');
    } finally {
      set_cargandoArchivo3(false);
      onUploadingChange(false);
      input.value = '';
    }
  }
  return <Box>
        <Typography variant="h5" sx={{}}>Recibo público</Typography>
        <br />
        <Typography variant="body2" sx={{
      textAlign: ''
    }}>
            Sube una foto clara de un recibo público de <strong>(los últimos 6 meses)</strong> de cualquiera de las siguientes empresas: <strong>EEH, UMAPS, Aguas de San Pedro, servicios de cable TIGO, Claro y Cable Color</strong>.
            <br /> El recibo debe mostrar la dirección de su vivienda.
            <br />
            <br />
            <strong>Si el recibo no cumple las condiciones mencionadas no será aceptado</strong>
        </Typography>
        <Grid sx={{
      mt: 1,
      mb: 1
    }} container spacing={2} alignItems="stretch">
            <Grid item xs={12} sm={6} sx={{
        display: 'flex',
        flexDirection: 'column'
      }}>
                {subidoArchivo3 && <Typography sx={{
          textAlign: 'center',
          color: '#5aad55'
        }}>
                        Se subió correctamente
                    </Typography>}
                    {errorArchivo3 && <Alert severity="error" sx={{ mb: 1 }}>{errorArchivo3}</Alert>}
                {(subidoArchivo3 || imageFiles3) && <img className="imgprevperfil" src={imagendata3 || imageFiles3} alt="preview" style={{
          width: '100%',
          height: 'auto',
          flexGrow: 1
        }} />}
            </Grid>
            <Grid item xs={12} sm={6} sx={{
        display: 'flex',
        flexDirection: 'column'
      }}>
                <img src={logoArani} // Usa la imagen importada
        alt="Logo Arani" style={{
          width: '100%',
          height: 'auto',
          flexGrow: 1
        }} />

            </Grid>
            <Grid item xs={12} sx={{
        display: 'flex',
        justifyContent: 'center',
        mt: 2
      }}>
                <Button fullWidth disabled={cargandoArchivo3 || subidoArchivo3} variant="contained" component="label" startIcon={<span className="material-symbols-outlined">cloud_upload</span>}>

                    {cargandoArchivo3 ? 'Subiendo...' : 'Subir recibo público'}
                  <input hidden onChange={enviarArchivo3} accept="image/*" type="file" />

                </Button>
            </Grid>
            <Grid item xs={12} sx={{
        display: 'flex',
        justifyContent: 'center',
        mt: 2
      }}>
                <Button onClick={cerrar || reiniciarpantalla} disabled={cargandoArchivo3} sx={{
          mt: 1,
          mr: 1
        }}>
                    Cerrar
                </Button>
            </Grid>
        </Grid>
    </Box>;
}
export default FormEditFile3;
