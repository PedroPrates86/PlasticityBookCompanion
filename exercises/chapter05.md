# Chapter 5 — Exercises

Use the laboratories at [the companion](https://pedroprates86.github.io/PlasticityBookCompanion/). Export CSV and document input parameters, units, observations and limitations.

## §5.1
1. Compare uniaxial tension (1,0,0) and hydrostatic stress (1,1,1). Expected von Mises equivalent stress: 1 and 0.
2. Select associated flow; compare the trace of the plastic strain increment and the incremental work. Change the potential to Hill48 and explain the angular deviation.
3. Move both points over the von Mises locus and test the incremental monotonicity inequality.

## §5.2
1. Compare Hosford m=2 and m=4 with von Mises; the curves coincide.
2. Set Hill48: F=G=H=0.5; L=M=N=1.5. Verify the three normalized directional results: sigma/Y=1, tau/Y=1/sqrt(3), r=1.
3. Compare Drucker c=0 and Drucker+L with unit transformation. Explore c within its allowed range.
4. Choose CPB06 with identity C, a=2, k=0. Recover von Mises. With k≠0 compare tensile/compressive radii. Use randomization; a sampled diagnostic cannot prove convexity.

## §5.3
1. Select perfect plasticity, no kinematic hardening, Y0=200 MPa, E=210 GPa. Yield in tension at approximately 0.000952 strain.
2. Compare Prager and Armstrong–Frederick with gamma=0. Their discrete integration is identical.
3. In a reversed uniaxial cycle compare the Bauschinger effect with C=0 and C>0. Inspect the yield residual and cumulative p.
4. Compare biaxial imposed deformation with tension–shear; interpret the plotted 2D section, not as a plane-stress simulation.

## §5.5.1–5.5.2
1. Generate zero-noise data, choose 0°, 90° tensile stresses only and inspect Jacobian rank. Add a 45° test and r-values.
2. Repeat with noise and compare estimates from different initial guesses.
3. Fit Swift with zero noise; verify recovery of known K and n. Reduce the strain range and increase noise.

## §5.5.3
1. Select book Case 1 and alpha=22.5°, 45°, 67.5°. Compare the angle evolution and the reconstructed Swift curve with and without rotation. At 45° the rotation is zero.
2. Repeat the shear test using pure shear stress, free sides and constrained sides. With von Mises all parasitic normal stresses vanish.
3. Choose von Mises and strain ratio 1 for the bulge test: the reconstructed stresses are equibiaxial. Change Hill48 F/G and the measured strain ratio, then quantify the error from the equibiaxial assumption.

## Deliverables
For every exercise: specify the mathematical model, test setup, units, plot and one physical explanation. State whether a result is guaranteed by the equations or only supported by numerical sampling. The exercises are original educational tasks, not copies of the book's figures.
