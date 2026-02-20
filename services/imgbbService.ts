
export const uploadToImgBB = async (file: File): Promise<string> => {
  const API_KEY = 'e53fa9fc0c628177dbe8e36b37f9971f'; // Tu API Key
  
  const formData = new FormData();
  formData.append('image', file);
  
  // ImgBB requiere el key como query param a veces, pero mejor en el body si es multipart, 
  // aunque la doc oficial dice query param para POST. Vamos a probar query param que es más seguro en JS puro.
  try {
      const response = await fetch(`https://api.imgbb.com/1/upload?key=${API_KEY}`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      
      if (data.success) {
        return data.data.url;
      } else {
        throw new Error(data.error?.message || 'Error desconocido de ImgBB');
      }
  } catch (error) {
      console.error("Error subiendo a ImgBB:", error);
      throw error;
  }
};
