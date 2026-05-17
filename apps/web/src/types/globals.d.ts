/// <reference types="@testing-library/jest-dom" />

declare module '*.css' {
    const styles: { readonly [key: string]: string };
    export default styles;
}
