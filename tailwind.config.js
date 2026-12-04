/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  // app.json pins userInterfaceStyle to "light", so NativeWind sets the color
  // scheme manually; on web that requires class-based dark mode.
  darkMode: 'class',
  theme: {
    // App type scale (design system), the same on Android, iOS and web (src/theme/setup.web.ts pins it on web).
    // H1 24 · H2 20 · nav title 18 · H3/body/button 16 · secondary 14 · caption/tab 12.
    fontSize: {
      '2xs': ['12px', '16px'],
      xs: ['12px', '16px'],
      sm: ['14px', '20px'],
      base: ['16px', '24px'],
      lg: ['18px', '26px'],
      xl: ['20px', '28px'],
      '2xl': ['24px', '32px'],
      '3xl': ['28px', '36px'],
    },
    extend: {
      colors: {
        // Màu chủ đạo tham khảo onthigplx.edu.vn (#2563eb)
        primary: { DEFAULT: '#2563eb', dark: '#1d4ed8', light: '#dbeafe', soft: '#eff6ff' },
        ink: '#1e293b',
        muted: '#64748b',
        page: '#f8fafc',
        danger: '#dc2626',
        success: '#16a34a',
      },
      borderRadius: { card: '18px' },
      boxShadow: {
        // Soft card shadow from the design; NativeWind turns it into shadow* / elevation on native.
        card: '0 3px 10px rgba(15, 23, 42, 0.06)',
        primary: '0 4px 12px rgba(37, 99, 235, 0.28)',
        bar: '0 -6px 20px rgba(15, 23, 42, 0.08)',
      },
    },
  },
  plugins: [],
};
