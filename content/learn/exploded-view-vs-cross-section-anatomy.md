# Exploded View vs Cross-Section: How to Read a 3D Anatomy or Machine Model (Draft for Review)

When inspecting an intricate 3D model—whether a living organ or an electric motor—two complementary visualization techniques make internal structure clear: **exploded views** and **cross-section slicing**.

## When to Use an Exploded View

An **exploded view** separates concentric or stacked components outward along their assembly axes while preserving their relative alignment.

- **Best for:** Multi-part machines and layered assemblies where you want to see how each part fits together without hiding anything.
- **Example:** In the [DC Electric Motor](/model/dc-electric-motor), separating the stator magnets, rotor armature, commutator, and brushes makes the current-reversal cycle immediately obvious.

## When to Use a Cross-Section Cutaway

A **cross-section** (clipping plane) slices cleanly through a solid outer casing along the X, Y, or Z axis, revealing hollow chambers, wall thickness, and internal fluid or magnetic paths.

- **Best for:** Enclosed biological organs and pressurized vessels where outer walls would otherwise block your view.
- **Example:** In [Human Heart Anatomy](/model/human-heart-anatomy) and [Human Respiratory System (Lungs)](/model/human-respiratory-lungs), slicing along the coronal plane shows chamber wall thickness and bronchial branching inside the thoracic cavity.

## Combining Both with Layer Dissection

In Physica360 Studio, you can combine **layer toggles** (hiding outer shells while keeping internal vessels or field lines visible) with **guided camera tours** to move systematically from whole-system context down to microscopic detail.
