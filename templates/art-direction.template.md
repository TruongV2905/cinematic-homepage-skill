# Art Direction

## 1. Document Metadata

| Field                 | Value                     |
| :-------------------- | :------------------------ |
| Project               | {{project_name}}          |
| Phase                 | 02 — Art Direction        |
| Status                | {{phase_status}}          |
| Requirements Revision | {{requirements_revision}} |
| Design Revision       | {{design_revision}}       |
| Approval Revision     | {{approval_revision}}     |
| Published Revision    | {{published_revision}}    |
| Last Updated          | {{updated_at}}            |

## D01 Brand Direction

- **Requirement References:** {{d01_requirement_refs}}
- **Brand Personality:** {{brand_personality}}
- **Audience Perception:** {{audience_perception}}
- **Emotional Direction:** {{emotional_direction}}
- **Communication Direction:** {{communication_direction}}
- **Visual Keywords:** {{visual_keywords}}
- **Anti-Directions:** {{brand_anti_directions}}
- **Rationale:** {{brand_rationale}}

## D02 Visual Concept

- **Requirement References:** {{d02_requirement_refs}}
- **Concept:** {{concept_name}}
- **Aesthetic & Mood:** {{aesthetic_mood}}
- **Visual Language:** {{visual_language}}
- **Color Direction:** {{color_direction}}
- **Typography Direction:** {{typography_direction}}
- **Imagery & Lighting:** {{imagery_lighting}}
- **Motion Character:** {{motion_character}}
- **Visual Signature:** {{visual_signature}}
- **Anti-Directions:** {{concept_anti_directions}}
- **Rationale & Trade-offs:** {{concept_rationale}}

| Reference | Source | Role | Applicable Principles |
| :-------- | :----- | :--- | :-------------------- |

{{visual_reference_rows}}

## D03 Color System

- **Canonical Values:** `design-tokens.json#/colors`
- **Rationale / Exceptions:** {{color_rationale}}

## D04 Typography System

- **Canonical Values:** `design-tokens.json#/typography`
- **Rationale / Exceptions:** {{typography_rationale}}

## D05 Layout System

- **Canonical Values:** `design-tokens.json#/layout`
- **Rationale / Exceptions:** {{layout_rationale}}

## D06 Visual Asset Direction

- **Requirement References:** {{d06_requirement_refs}}
- **Imagery Direction:** {{asset_imagery_direction}}
- **Product Identity Constraints:** {{identity_constraints}}
- **Material & Texture:** {{material_texture_direction}}
- **Lighting & Atmosphere:** {{lighting_direction}}
- **Production Constraints:** {{production_constraints}}
- **Existing Asset Inventory:** REQUIREMENTS.md — R09

| Media Type | Direction | Source Ref | Availability | Usage Rights | Fallback |
| :--------- | :-------- | :--------- | :----------- | :----------- | :------- |

{{media_direction_rows}}

## D07 Wireframe and Composition

| Viewport | Artifact                   |
| :------- | :------------------------- |
| Desktop  | {{desktop_wireframe_path}} |
| Mobile   | {{mobile_wireframe_path}}  |

- **Layout Rationale:** {{wireframe_rationale}}

### Responsive Exceptions

| Section ID | Viewport | Exception | Rationale |
| :--------- | :------- | :-------- | :-------- |

{{responsive_exception_rows}}

### Retired Section IDs

| Section ID | Retired Revision | Reason |
| :--------- | :--------------- | :----- |

{{retired_section_rows}}

### Section ID Migrations

| Previous IDs | Replacement IDs | Revision | Reason |
| :----------- | :-------------- | :------- | :----- |

{{section_migration_rows}}

## D08 Motion Direction

- **Motion Purpose:** {{motion_purpose}}
- **Visual Rhythm:** {{visual_rhythm}}
- **Reveal Character:** {{reveal_character}}
- **Section Continuity:** {{section_continuity}}
- **Media Behavior:** {{media_behavior}}
- **Reduced-Motion Fallback:** {{reduced_motion_fallback}}
- **Media-Unavailable Fallback:** {{media_unavailable_fallback}}
- **Rendered Validation Requirements:** {{rendered_validation_requirements}}

### Styleframe References

| Role        | Section ID          | Artifact                 |
| :---------- | :------------------ | :----------------------- |
| Hero        | {{hero_section_id}} | {{hero_styleframe_path}} |
| Key Section | {{key_section_id}}  | {{key_styleframe_path}}  |

## Assumptions

| Decision ID | Assumption | Source | Affected Phases |
| :---------- | :--------- | :----- | :-------------- |

{{assumption_rows}}

## Delegated Decisions

| Decision ID | Delegated Scope | Rationale | Affected Phases |
| :---------- | :-------------- | :-------- | :-------------- |

{{delegated_decision_rows}}

## Deferred Details

| Parent ID | Detail | Reason | Resolution Deadline | Dependencies | Fallback | Affected Phases |
| :-------- | :----- | :----- | :------------------ | :----------- | :------- | :-------------- |

{{deferred_detail_rows}}

## Unresolved Blockers

| Blocker ID | Related IDs | Description | Required Resolution | Affected Phases |
| :--------- | :---------- | :---------- | :------------------ | :-------------- |

{{unresolved_blocker_rows}}

## Change History

| Revision | Decision IDs | Change | Reason | Source | Timestamp | Affected Phases |
| :------- | :----------- | :----- | :----- | :----- | :-------- | :-------------- |

{{change_history_rows}}

## Custom Notes

<!-- CUSTOM_NOTES -->
