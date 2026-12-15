This folder contains sources to embed the Piskel editor (https://www.piskelapp.com/) so that it can
be used directly from GDevelop to edit images.

GD uses an updated version of piskel from <https://github.com/GDevelopApp/piskel> on `master` branch.
It contains a number of advanced color manipulation features and improvements to aid artists.

Piskel sources are downloaded by `import-zipped-editor.js` script. They are raw, unchanged sources
of the Piskel editor build. Sources will be stored in the `piskel-editor` folder.
See `piskel-main.js` for the code running the editor.
See `LocalExternalEditorWindow.js` and `LocalResourceExternalEditors.js` for the desktop bridge, and `BrowserResourceExternalEditors.js` for the web iframe bridge that passes image data between GDevelop and Piskel.

The bundled editor is based on the GDevelop Piskel fork at <https://github.com/GDevelopApp/piskel>.
Piskel is Copyright Julian Descottes and contributors, and is distributed under the Apache License 2.0.
See the adjacent `LICENSE` file for the full license text.
