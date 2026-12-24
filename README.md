# Plasticity Book Companion

Interactive educational companion to **Elasticidade e Plasticidade — Teoria e Prática**, Chapters 1–6. The book is the primary reference for the platform: the laboratories complement its concepts, notation and organization. Maintainer: Pedro Prates, University of Aveiro, Portugal.

## Primary reference

Fernandes, José Valdemar; Prates, Pedro; Oliveira, Marta (2026). *Elasticidade e Plasticidade — Teoria e Prática*. FCA, 1st edition, October 2026. ISBN 978-972-722-955-0. [Publisher’s catalogue](https://m.fca.pt/pt/catalogo/engenharias/engenharia/elasticidade-e-plasticidade/).

[![Book cover](assets/elasticidade-plasticidade-cover.jpg)](https://m.fca.pt/pt/catalogo/engenharias/engenharia/elasticidade-e-plasticidade/)

[Launch the companion](https://pedroprates86.github.io/PlasticityBookCompanion/) · Version 0.13

## Chapter map

| Section | Digital resource | Contents |
| --- | --- | --- |
| 5.1 | [Plasticity Fundamentals Lab](https://pedroprates86.github.io/PlasticityBookCompanion/chapter05/5.1-fundamentals/) | 3D stress tensor, principal values, invariants, associated/non-associated flow, incremental work and sampled monotonicity |
| 5.2 | [Yield Criteria Lab](https://pedroprates86.github.io/PlasticityBookCompanion/chapter05/5.2-yield-criteria/) | Tresca, von Mises, Hosford, Drucker, Hill48, Drucker+L, isotropic CPB and orthotropic CPB06; section plots, 3D wireframe, directional stresses and r; sampled admissibility diagnostics |
| 5.3 | [Hardening Lab](https://pedroprates86.github.io/PlasticityBookCompanion/chapter05/5.3-hardening/) | 3D small-strain J2 point update; uniaxial strain loading with zero lateral stresses solved incrementally, imposed multiaxial strain paths; isotropic laws (perfect, linear, Swift, Ludwik, Voce, Voce+linear), Prager and Armstrong–Frederick |
| 5.4 Standardization and equivalence | [ConstitutiveEquivalenceLab](https://pedroprates86.github.io/ConstitutiveEquivalenceLab/) | Independent existing application |
| 5.5.1–5.5.2 | [Material Identification Lab](https://pedroprates86.github.io/PlasticityBookCompanion/chapter05/5.5-identification/) | Synthetic reference data, interactive manual fitting of eight yield criteria and seven isotropic hardening laws, bounded LM/Gauss–Newton, objective map and trajectory, Jacobian diagnostics |
| 5.5.3 | [Virtual Testing Lab](https://pedroprates86.github.io/PlasticityBookCompanion/chapter05/5.5.3-virtual-testing/) | Off-axis tension with axis rotation; simple shear with three boundary conditions; hydraulic bulge membrane analysis, synthetic hardening-curve reconstruction |

## Organization

The page maintains stable section anchors for book links and QR codes. Each new laboratory has a separate HTML page, uses `assets/constitutive.js` for physics and `assets/ui.js` for controls and charts, and `assets/workspace.js` for accessible result tabs, contextual parameter groups and chart exports. Version 0.3 improves the interface, including responsive layouts, paired numeric inputs and sliders, and visual separation of experiments. Version 0.4 uses native MathML for mathematical notation (no external library), typeset graph labels and a restrained technical-book layout. Version 0.5 adds a more contemporary responsive workspace, chapter navigation across labs and a collapsible mobile parameter panel, preserving all numerical formulations. Version 0.7 adds a graphite-and-teal appearance with persistent light/dark mode, contextual MathML model equations, PNG and SVG figure exports with independent light/dark selection, and PNG export of the 3D yield surface. CSV and numerical formulations are unchanged. The constitutive library remains unchanged. No external libraries or server-side computation. Download the whole repository to run locally (assets are shared). Section 5.4 and its external repository were not modified in this revision.

## Numerical validation

Run:
```sh
node validation/constitutive.test.js
```
Checks are included for tensor transformations, invariant eigenvalues, isotropic limit criteria, Euler identity, off-axis tensile rotation, shear constraints, membrane equilibrium, J2 return mapping, reversal, Prager hardening and exact Swift recovery. The tests were executed in an isolated JavaScript runtime. They are consistency checks, not independent validation against an FE code or experiments. See [exercises/chapter05.md](exercises/chapter05.md).

## Scope

All applications are educational prototypes. Yield surfaces use RD uniaxial normalization. For Drucker we adopt the conservative interval c ∈ [−3.375, 2.25], stated in §5.2.3; the separately printed upper endpoint in the manuscript's Drucker+L section differs and should be checked. The random-direction convexity check is a diagnostic only, and the 3D wireframe truncates near unbounded hydrostatic directions. Nonsmooth Tresca flow is not unique. CB2001, Yld2000-2d and other models are not implemented in the new lab.

The hardening solver uses backward Euler for the Armstrong–Frederick law, small-strain J2 plasticity and isotropic elasticity. Multiaxial examples are strain-controlled, not a general plane-stress FE update. The virtual tests use Hill48, incremental small-deformation associated flow, prescribed rotation or measured strain ratios, and membrane assumptions. They do not model specimen geometry, contact or heterogeneous fields. The book's CPB2x shear figures have not been reproduced. The bulge input indicators and synthetic curve demonstration are distinguished on screen.

Identification uses synthetic data only. General inverse FEM, ML training, independent UMMDp/FE validation, full reproduction of the book's figures and experimental datasets remain future work.

The chapter manuscript is not redistributed here. Final bibliographic and equation references can be added when confirmed.

## v0.7 — Full book companion

The portal now covers all six chapters, retaining the existing repository name and chapter 5 URLs. Newly implemented experiences:
- Chapter 1: synthetic tension, engineering/true measures, force maximum, hardening rate, logarithmic fitting.
- Chapter 2: stress tensors, full principal basis, invariants, arbitrary plane traction and Mohr circles, 3D reference rotations.
- Chapter 3: finite kinematics, polar decomposition, infinitesimal, Green–Lagrange and logarithmic strain.
- Chapter 4: isotropic/orthotropic elasticity, one illustrative general-anisotropy coupling, positive-definite compliance checks, in-plane properties and elastic energy.
- Chapter 6: actual 1D variable-section bar FE solution and mesh convergence; analytical flange-edge anisotropy; idealized elastic-perfectly plastic bending; simply supported elastic plate buckling. These are **not** reproductions of the industrial MEF simulations in the book.
- Chapter 5.1 focuses on plasticity; tensor exploration now belongs to chapter 2. Other chapter 5 labs and the separate Constitutive Equivalence Lab remain independent.
- Original synthetic examples and calculations only; no book figures, confidential manuscript or experimental datasets distributed. Industrial benchmarks, complete general anisotropy, additional yield/hardening criteria, and ML notebooks remain future extensions.

Run `node validation/foundations.test.js` for foundational checks, in addition to the prior constitutive tests.

### Stress Tensor Lab — v0.8
Interactive orthographic 3D stress element: component and resultant arrows, visible/opposite faces, fixed or automatic stress scale, freely rotating camera and keyboard controls, principal and rotated coordinate frames, and an arbitrary centre plane clipped to the cube with normal/tangential traction decomposition. Book notation: [T], T_n, σ and τ. Arrow lengths are schematic and scaled in MPa; camera motion is not a physical loading history. Numerical checks: `node validation/stress3d.test.js`.

### Labs 1–3 — v0.9
The virtual tensile test is displacement-controlled and supports direct grip dragging, playback, live diagrams and data export. The post-maximum-force branch uses an explicitly approximate two-zone model (25% initial gauge length continues plastically; outer zone unloads elastically under equal force). No measured data or fracture criterion. Chapter 1 symbols follow the text: F, Δl, l₀, A₀, σ_C, e, σ, ε, εᵖ. Chapter 2 adds orthographic views and intuitive direction/elevation controls for plane normals, fixed/moving rotation conventions, and R with new basis vectors as rows per Eq. (2.19). Chapter 3 overlays an undeformed and deformed cube or displays them side by side, with interpolated homogeneous kinematics and live tensors. Numerical checks: `node validation/interactive-labs.test.js`.

## v0.10 — Tensile ranges and incremental reference-frame rotations

- Expanded tensile controls from zero up to broader exploratory limits, with explicit guards for zero modulus/area/length and for excessive elastic strain in the linear-elastic approximation.
- Chapter 1 replaces the redundant synthetic fit with engineering-to-true stress conversion and its error before/after necking; parameter identification remains in Chapter 5.5.
- Chapter 2 now previews and commits successive rotations about an explicitly selected fixed or current moving axis, with a dashed axis indicator. If Q contains the current axes in its columns, the update is Qnew = D Q for a fixed-axis rotation and Qnew = Q D for a moving-axis rotation. The book's coordinate transformation is R = Qnewᵀ.
- Added tests for actual axis preservation, including a 90° + 90° intrinsic rotation example, and tensile endpoint/zero-stress cases.

Run `node validation/interactive-labs.test.js`, `node validation/stress3d.test.js`, and `node validation/foundations.test.js`.

## v0.11 — Three live rotation sliders

The Stress Tensor Lab now offers three simultaneous controls (one per axis in the selected frame). Each slider movement updates the current orientation by its angular increment, about the fixed or instantaneous moving axis. The slider readings are not absolute Euler angles; the interaction history determines the orientation. Changing frame or centering the sliders preserves the current orientation. Reset orientation restores the original coordinate frame.

## v0.12 — Chapter 3 book notation

The Strain Tensor Lab adopts the notation of sections 3.1–3.5: three directional logarithmic strains εxx, εyy, εzz and three engineering angular strains γxy, γxz, γyz (tangent of the change in angle). The element geometry is reconstructed from the six edge lengths/angles via a positive-definite Gram matrix, with an explicit alert for incompatible angular combinations. The geometric representation of section 3.2 is distinguished from the infinitesimal Cauchy strain εij and finite Green–Lagrange strain Eij (both denoted D in the book). The comparison tab follows Figs. 3.8 and 3.10 and the initial/current element overlays are retained. The rigid-body orientation is chosen for visualization, not determined by the six geometric inputs.

Optional dimension lines annotate the current edge length ratios directly on the element. The companion table shows conventional relative elongation Δl/l₀ alongside the logarithmic measure. In orthogonal views an edge pointing out of the screen is not dimensioned.

## v0.13 — Book identity

Book cover and bibliographic reference, editorial-style condensed headings (Oswald, OFL), white, petroleum blue and orange palette, responsive chapter portal and consistent internal laboratory styling. The independent section 5.4 application is unchanged.

## License

The Plasticity Book Companion applications and source code are distributed under the [MIT License](LICENSE). The referenced book and its cover are not licensed under MIT. The Oswald font is distributed separately under the [SIL Open Font License](assets/fonts/Oswald-OFL.txt).


## v0.14 — Tensile curve treatment and mathematical typography

The Chapter 1 curve treatment now shows the same selected measurement on the force–elongation and conventional/converted-real curves. It applies the definitions of sections 1.2–1.4 and Eqs. (1.2)–(1.3), stopping the real curve conversion at maximum force. Local post-necking model values are distinguished from quantities inferred from global measurements. The hardening rate uses total logarithmic strain for the Considère comparison. Across the internal labs, scalar symbols are italic, whole vectors/tensors are bold upright where explicitly represented, coordinate indices are italic, and units, numbers, descriptive indices, differential operators and named functions are upright. Native select labels necessarily remain plain text. The independent section 5.4 project was not edited.

## v0.15 — 3D surfaces, coordinate indices and energy density

The Yield Criteria Lab uses a 160 × 80 sampled surface with depth-sorted shading, optional sparse mesh and orthogonal views. The three-normal-stress section is generated as an open hydrostatic extrusion, not a closed radial surface; other near-degenerate directions are omitted and flagged. Coordinate indices use individual MathML identifiers, italic HTML/SVG subscripts and formatted selected stress coordinates. Plastic work and elastic energy density are expressed in N·mm/mm³ (numerically equal to MPa, mJ/mm³ and MJ/m³). The dimensionless normalized incremental work in §5.1 remains normalized by Y. Section 5.4 was not modified.

## v0.16 — Interactive material identification, reference surfaces and diagnostics

- Material Identification Lab: independent synthetic reference and candidate models; eight criteria and seven isotropic hardening laws; editable and lockable parameters, bounded Levenberg–Marquardt and Gauss–Newton, objective map with selectable parameter axes and a projected accepted trajectory, iteration replay, sensitivities and CSV. Integer exponents are selected manually; the map is a conditional two-dimensional slice, not the full objective in a high-dimensional parameter space. Synthetic directional and hardening observations are independent, not a multiaxial history or FEMU.
- Yield Criteria Lab: 240 × 120 faces, transparent active and reference surfaces, rotation preview mesh, 2880 × 1800 PNG export, directional and convexity-screening alerts (480 sampled pairs; not a certification).
- Virtual Testing Lab: dedicated interactive shear specimen diagram with geometry, applied forces, grips and relative material axes. The geometry is a schematic, not to scale, and does not simulate heterogeneity.
- Section 5.4 remains independent and unchanged.
