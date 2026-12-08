import axios from 'axios';
export const staffApi=axios.create({headers:{'X-FourPizza-Client':'staff'},timeout:15000});
staffApi.interceptors.response.use(response=>response,error=>{
 if(error.response?.status===401)window.dispatchEvent(new Event('fourpizza:staff-expired'));
 return Promise.reject(error);
});
