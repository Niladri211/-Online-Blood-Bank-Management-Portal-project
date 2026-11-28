package com.bloodbank.entity;

public enum ComponentType {
    WHOLE_BLOOD("Whole Blood", 35),
    PACKED_RBC("Packed Red Blood Cells (PRBC)", 42),
    PLATELETS("Random Donor Platelets (RDP)", 5),
    FRESH_FROZEN_PLASMA("Fresh Frozen Plasma (FFP)", 365),
    CRYOPRECIPITATE("Cryoprecipitate", 365);

    private final String label;
    private final int shelfLifeDays;

    ComponentType(String label, int shelfLifeDays) {
        this.label = label;
        this.shelfLifeDays = shelfLifeDays;
    }

    public String getLabel() {
        return label;
    }

    public int getShelfLifeDays() {
        return shelfLifeDays;
    }
}
