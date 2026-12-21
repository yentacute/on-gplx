/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  // app.json pins userInterfaceStyle to "light", so NativeWind sets the color
  // scheme manually; on web that requires class-based dark mode.
  darkMode: 'class',
  theme: {
    // App type scale, the same on Android, iOS and web (src/theme/setup.web.ts pins it on web).
    // Body text 17 like iOS/Android reading apps; answers and secondary text 15, captions 13.
    fontSize: {
      '2xs': ['12px', '16px'],
      xs: ['13px', '18px'],
      sm: ['15px', '22px'],
      base: ['17px', '24px'],
      lg: ['19px', '26px'],
      xl: ['21px', '28px'],
      '2xl': ['24px', '30px'],
      '3xl': ['28px', '34px'],
    },
    extend: {
      colors: {
        // Màu chủ đạo tham khảo onthigplx.edu.vn (#2563eb)
        primary: { DEFAULT: '#2563eb', dark: '#1d4ed8', light: '#dbeafe' },
        danger: '#dc2626',
        success: '#16a34a',
        // Xanh than nhạt cho đáp án đang chọn và nút Xác nhận.
        navy: '#34588c',
      },
    },
  },
  plugins: [],
};
