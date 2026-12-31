// Trang tĩnh nằm trên Pages; phần dữ liệu, đăng nhập chuyển nguyên yêu cầu sang Worker ban-do-3d-my-tho
export const onRequest = ({ request, env }) => env.API.fetch(request);
