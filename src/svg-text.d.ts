/** Permet à un test de lire un dessin comme du texte : `import x from './x.svg' with { loader: 'text' }`. */
declare module '*.svg' {
  const content: string;
  export default content;
}
