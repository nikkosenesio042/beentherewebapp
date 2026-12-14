// Design tokens from the supplied Colors PDF and Components Guide.
// Keep in sync with the @theme block in app/globals.css.
type Scale = Record<50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950, string>;

export const tokens: {
  orange: Scale;
  green: Scale;
  neutral: Scale;
  brandGreen: string;
  white: string;
} = {
  orange: {
    50: "#FFEEEE", 100: "#FFE4E0", 200: "#FFC5BA", 300: "#FFA794", 400: "#FF8767",
    500: "#FF6000", 600: "#DF4600", 700: "#A73300", 800: "#722000", 900: "#451000", 950: "#2C0700",
  },
  green: {
    50: "#8FFFDA", 100: "#00FBB6", 200: "#00D297", 300: "#00AD7C", 400: "#00885F",
    500: "#006445", 600: "#005139", 700: "#003E2A", 800: "#002B1C", 900: "#001B0F", 950: "#001208",
  },
  neutral: {
    50: "#F4F4F4", 100: "#E5E5E5", 200: "#C9C9C9", 300: "#AEAEAE", 400: "#939393",
    500: "#797979", 600: "#616161", 700: "#474747", 800: "#303030", 900: "#1B1B1B", 950: "#111111",
  },
  // Brand green used by the logo files and selected chips (owner decision: keep as supplied).
  brandGreen: "#036147",
  white: "#FFFFFF",
};
