import { router, useLocalSearchParams } from 'expo-router';
import { Activity, CalendarDays, ChevronRight, ClipboardList, FileText, Pencil, Pill, Plus, Stethoscope, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppHeader from '../../../../src/components/layout/AppHeader';
import { useDeleteCondition, usePatientConditions } from '../../../../src/hooks/useConditions';
import { useDeleteEncounter, usePatientEncounters } from '../../../../src/hooks/useEncounters';
import { useDeleteMedicationRequest, usePatientMedicationRequests } from '../../../../src/hooks/useMedicationRequests';
import { useDeleteObservation, usePatientObservations } from '../../../../src/hooks/useObservations';
import { usePatient } from '../../../../src/hooks/usePatients';
import { colors, spacing, typography } from '../../../../src/theme';


// -----------------------------------------------------------------------------
// General helpers
// -----------------------------------------------------------------------------

const formatDate = value => {
  if (!value) return 'Date not recorded';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Date not recorded';

  return date.toLocaleString('en-NG');
};

const getPatientResource = data => data?.resource ?? data;

const getPatientName = patient => {
  const names = patient?.name ?? [];

  if (!names.length) return 'Patient';

  const name = names.find(item => item.use === 'official') ?? names[0];

  return (
    [...(name.given ?? []), name.family]
      .filter(Boolean)
      .join(' ') || 'Patient'
  );
};

const getBundleResources = (bundle, resourceType) => {
  if (!bundle) return [];

  if (Array.isArray(bundle)) {
    return bundle.filter(
      item => !resourceType || item?.resourceType === resourceType
    );
  }

  if (bundle.resourceType === resourceType) {
    return [bundle];
  }

  return (bundle.entry ?? [])
    .map(entry => entry.resource)
    .filter(
      resource =>
        resource &&
        (!resourceType || resource.resourceType === resourceType)
    );
};

// -----------------------------------------------------------------------------
// Encounter helpers
// -----------------------------------------------------------------------------

const getEncounterDate = encounter =>
  encounter?.period?.start ??
  encounter?.actualPeriod?.start ??
  encounter?.date ??
  encounter?.meta?.lastUpdated ??
  null;

const getEncounterTitle = encounter => {
  const type =
    encounter?.type?.[0]?.text ??
    encounter?.type?.[0]?.coding?.[0]?.display;

  const serviceType =
    encounter?.serviceType?.text ??
    encounter?.serviceType?.coding?.[0]?.display;

  return (
    type ||
    serviceType ||
    encounter?.class?.display ||
    'Clinical Encounter'
  );
};

const getEncounterStatus = status => {
  const labels = {
    planned: 'Planned',
    arrived: 'Arrived',
    triaged: 'Triaged',
    'in-progress': 'In Progress',
    onleave: 'On Leave',
    finished: 'Finished',
    cancelled: 'Cancelled',
    entered_in_error: 'Entered in Error',
    unknown: 'Unknown',
  };

  return labels[status] ?? status ?? 'Unknown';
};

const getEncounterClass = encounter =>
  encounter?.class?.display ??
  encounter?.class?.code ??
  'Not specified';

// -----------------------------------------------------------------------------
// Observation helpers
// -----------------------------------------------------------------------------

const getObservationDate = observation =>
  observation?.effectiveDateTime ??
  observation?.effectivePeriod?.start ??
  observation?.issued ??
  observation?.meta?.lastUpdated ??
  null;

const getObservationTitle = observation =>
  observation?.code?.text ??
  observation?.code?.coding?.[0]?.display ??
  observation?.category?.[0]?.text ??
  'Clinical Observation';

const getObservationNotes = observation =>
  observation?.note
    ?.map(item => item.text)
    .filter(Boolean)
    .join('\n') ?? '';

const getComponentCode = component =>
  component?.code?.coding?.[0]?.code ??
  component?.code?.text ??
  '';

const getComponentName = component =>
  component?.code?.text ??
  component?.code?.coding?.[0]?.display ??
  'Measurement';

const getComponentValue = component => {
  const quantity = component?.valueQuantity;

  if (quantity) {
    const value = quantity.value ?? '';
    const unit = quantity.unit ?? '';

    return `${value}${unit ? ` ${unit}` : ''}`.trim();
  }

  if (component?.valueString !== undefined) {
    return component.valueString;
  }

  if (component?.valueCodeableConcept) {
    return (
      component.valueCodeableConcept.text ??
      component.valueCodeableConcept.coding?.[0]?.display ??
      'Recorded'
    );
  }

  if (component?.valueBoolean !== undefined) {
    return component.valueBoolean ? 'Yes' : 'No';
  }

  return 'Not recorded';
};

const getQuantityValue = observation => {
  const quantity = observation?.valueQuantity;

  if (!quantity) return null;

  return `${quantity.value ?? ''}${
    quantity.unit ? ` ${quantity.unit}` : ''
  }`.trim();
};

const isVitalSignsObservation = observation => {
  const categories = observation?.category ?? [];

  return categories.some(category => {
    const codings = category?.coding ?? [];

    return (
      codings.some(coding => coding.code === 'vital-signs') ||
      category?.text?.toLowerCase() === 'vital signs'
    );
  });
};

const getVitalSignItems = observation => {
  const components = observation?.component ?? [];

  const systolic = components.find(
    item => getComponentCode(item) === '8480-6'
  );

  const diastolic = components.find(
    item => getComponentCode(item) === '8462-4'
  );

  const bloodPressure = [];

  if (systolic) {
    bloodPressure.push(
      systolic.valueQuantity?.value ?? getComponentValue(systolic)
    );
  }

  if (diastolic) {
    bloodPressure.push(
      diastolic.valueQuantity?.value ?? getComponentValue(diastolic)
    );
  }

  const items = [];

  if (bloodPressure.length) {
    const unit =
      systolic?.valueQuantity?.unit ??
      diastolic?.valueQuantity?.unit ??
      'mmHg';

    items.push({
      label: 'Blood Pressure',
      value: `${bloodPressure.join('/')}${unit ? ` ${unit}` : ''}`,
    });
  }

  const componentLabels = {
    '8310-5': 'Temperature',
    '8867-4': 'Heart Rate',
    '9279-1': 'Respiratory Rate',
    '2708-6': 'Oxygen Saturation',
    '29463-7': 'Weight',
    '8302-2': 'Height',
    '39156-5': 'BMI',
  };

  components.forEach(component => {
    const code = getComponentCode(component);

    if (code === '8480-6' || code === '8462-4') return;

    items.push({
      label: componentLabels[code] ?? getComponentName(component),
      value: getComponentValue(component),
    });
  });

  return items;
};

const getObservationValue = observation => {
  if (observation?.valueQuantity) {
    return getQuantityValue(observation);
  }

  if (observation?.valueString !== undefined) {
    return observation.valueString;
  }

  if (observation?.valueCodeableConcept) {
    return (
      observation.valueCodeableConcept.text ??
      observation.valueCodeableConcept.coding?.[0]?.display ??
      'Recorded'
    );
  }

  if (observation?.valueInteger !== undefined) {
    return String(observation.valueInteger);
  }

  if (observation?.valueBoolean !== undefined) {
    return observation.valueBoolean ? 'Yes' : 'No';
  }

  if (observation?.component?.length) {
    return `${observation.component.length} measurement(s)`;
  }

  return 'No result recorded';
};

const getObservationReferenceId = reference => {
  if (!reference) return null;

  return reference
    .replace(/^Observation\//, '')
    .split('/')
    .pop();
};

const getHasMemberIds = observation =>
  (observation?.hasMember ?? [])
    .map(member => getObservationReferenceId(member?.reference))
    .filter(Boolean);

const isClinicalRecordingObservation = observation =>
  isVitalSignsObservation(observation) ||
  getHasMemberIds(observation).length > 0;

const getLabResultValue = observation => {
  if (observation?.valueQuantity) {
    return getQuantityValue(observation);
  }

  if (observation?.valueString !== undefined) {
    return observation.valueString;
  }

  if (observation?.valueCodeableConcept) {
    return (
      observation.valueCodeableConcept.text ??
      observation.valueCodeableConcept.coding?.[0]?.display ??
      'No result recorded'
    );
  }

  if (observation?.valueInteger !== undefined) {
    return String(observation.valueInteger);
  }

  if (observation?.valueBoolean !== undefined) {
    return observation.valueBoolean ? 'Yes' : 'No';
  }

  return 'No result recorded';
};

const getLabStatusLabel = status => {
  const labels = {
    registered: 'Registered',
    preliminary: 'Preliminary',
    final: 'Final',
    amended: 'Amended',
    corrected: 'Corrected',
    cancelled: 'Cancelled',
    'entered-in-error': 'Entered in Error',
    unknown: 'Unknown',
  };

  return labels[status] ?? status ?? 'Unknown';
};

// -----------------------------------------------------------------------------
// Condition helpers
// -----------------------------------------------------------------------------

const getConditionDate = condition =>
  condition?.onsetDateTime ??
  condition?.onsetPeriod?.start ??
  condition?.recordedDate ??
  condition?.meta?.lastUpdated ??
  null;

const getConditionTitle = condition =>
  condition?.code?.text ??
  condition?.code?.coding?.find(item => item?.display)?.display ??
  condition?.code?.coding?.find(item => item?.code)?.code ??
  'Clinical Condition';

const getConditionClinicalStatus = condition =>
  condition?.clinicalStatus?.text ??
  condition?.clinicalStatus?.coding?.[0]?.display ??
  condition?.clinicalStatus?.coding?.[0]?.code ??
  'Status not recorded';

const getConditionVerificationStatus = condition =>
  condition?.verificationStatus?.text ??
  condition?.verificationStatus?.coding?.[0]?.display ??
  condition?.verificationStatus?.coding?.[0]?.code ??
  null;

const getConditionNotes = condition =>
  condition?.note?.map(item => item?.text).filter(Boolean).join('\n') ?? '';

const getConditionCategory = condition =>
  condition?.category?.[0]?.text ??
  condition?.category?.[0]?.coding?.[0]?.display ??
  null;

const getConditionSeverity = condition =>
  condition?.severity?.text ??
  condition?.severity?.coding?.[0]?.display ??
  null;

// -----------------------------------------------------------------------------
// Medication Request helpers
// -----------------------------------------------------------------------------

const getMedicationName = medicationRequest => {
  const medication = medicationRequest?.medicationCodeableConcept;

  return (
    medication?.text ??
    medication?.coding?.find(item => item?.display)?.display ??
    medicationRequest?.medicationReference?.display ??
    'Medication not specified'
  );
};

const getMedicationDate = medicationRequest =>
  medicationRequest?.authoredOn ??
  medicationRequest?.meta?.lastUpdated ??
  null;

const getMedicationStatus = status => {
  const labels = {
    active: 'Active',
    'on-hold': 'On Hold',
    cancelled: 'Cancelled',
    completed: 'Completed',
    entered_in_error: 'Entered in Error',
    stopped: 'Stopped',
    draft: 'Draft',
    unknown: 'Unknown',
  };

  return labels[status] ?? status ?? 'Unknown';
};

const getMedicationDosage = medicationRequest => {
  const instructions = medicationRequest?.dosageInstruction ?? [];

  return instructions
    .map(instruction => {
      if (instruction.text) return instruction.text;

      const dose = instruction.doseAndRate?.[0]?.doseQuantity;
      const doseText = dose
        ? `${dose.value ?? ''} ${dose.unit ?? ''}`.trim()
        : '';

      const route =
        instruction.route?.text ??
        instruction.route?.coding?.[0]?.display;

      const frequency = instruction.timing?.code?.text;

      return [doseText, route, frequency]
        .filter(Boolean)
        .join(' • ');
    })
    .filter(Boolean)
    .join('\n');
};

const getMedicationQuantity = medicationRequest => {
  const dispense = medicationRequest?.dispenseRequest;

  if (!dispense) return null;

  const quantity = dispense.quantity;

  if (quantity) {
    return `${quantity.value ?? ''} ${quantity.unit ?? ''}`.trim();
  }

  return null;
};

// -----------------------------------------------------------------------------
// Status color
// -----------------------------------------------------------------------------

const getStatusColor = status => {
  if (
    status === 'finished' ||
    status === 'final' ||
    status === 'active' ||
    status === 'completed'
  ) {
    return colors.success;
  }

  if (
    status === 'cancelled' ||
    status === 'entered-in-error' ||
    status === 'entered_in_error' ||
    status === 'stopped'
  ) {
    return colors.danger;
  }

  if (
    status === 'in-progress' ||
    status === 'preliminary' ||
    status === 'on-hold'
  ) {
    return colors.warning;
  }

  return colors.textSecondary;
};

// -----------------------------------------------------------------------------
// Add actions
// -----------------------------------------------------------------------------

const clinicalActions = [
  {
    key: 'encounter',
    title: 'Add Encounter',
    description: 'Record a patient visit or clinical encounter',
    icon: Stethoscope,
    route: 'encounters/create',
  },
  {
    key: 'observation',
    title: 'Add Observation',
    description: 'Record vital signs and clinical observations',
    icon: Activity,
    route: 'observations/create',
  },
  {
    key: 'condition',
    title: 'Add Condition',
    description: 'Record a diagnosis or clinical condition',
    icon: ClipboardList,
    route: 'conditions/create',
  },
  {
    key: 'medication',
    title: 'Add Medication Request',
    description: 'Create a medication prescription',
    icon: Pill,
    route: 'medication-requests/create',
  },
];

// -----------------------------------------------------------------------------
// Encounter card
// -----------------------------------------------------------------------------

const EncounterCard = ({
  encounter,
  onEdit,
  onDelete,
  deleting = false,
}) => {
  const status = encounter?.status ?? 'unknown';
  const statusColor = getStatusColor(status);

  return (
    <View style={styles.recordCard}>
      <View style={styles.recordHeader}>
        <View style={styles.recordIcon}>
          <Stethoscope size={19} color={colors.primary} />
        </View>

        <View style={styles.recordHeaderInfo}>
          <Text style={styles.recordTitle}>
            {getEncounterTitle(encounter)}
          </Text>

          <Text style={styles.recordDate}>
            {formatDate(getEncounterDate(encounter))}
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: `${statusColor}18` },
          ]}
        >
          <Text style={[styles.statusText, { color: statusColor }]}>
            {getEncounterStatus(status)}
          </Text>
        </View>
      </View>

      <View style={styles.recordDivider} />

      <View style={styles.recordDetailRow}>
        <Text style={styles.detailLabel}>Class</Text>
        <Text style={styles.detailValue}>
          {getEncounterClass(encounter)}
        </Text>
      </View>

      {encounter?.reasonCode?.[0]?.text ? (
        <View style={styles.recordDetailRow}>
          <Text style={styles.detailLabel}>Reason</Text>
          <Text style={styles.detailValue}>
            {encounter.reasonCode[0].text}
          </Text>
        </View>
      ) : null}

      {encounter?.id ? (
        <View style={styles.recordFooter}>
          <Text style={styles.recordReference}>Encounter record</Text>
        </View>
      ) : null}

      <View style={styles.observationActions}>
        <Pressable
          style={styles.editObservationButton}
          onPress={onEdit}
          disabled={deleting}
        >
          <Pencil size={16} color={colors.primary} />
          <Text style={styles.editObservationButtonText}>Edit</Text>
        </Pressable>

        <Pressable
          style={styles.deleteObservationButton}
          onPress={onDelete}
          disabled={deleting}
        >
          {deleting ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            <Trash2 size={16} color={colors.danger} />
          )}

          <Text style={styles.deleteObservationButtonText}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

// -----------------------------------------------------------------------------
// Clinical recording card
// -----------------------------------------------------------------------------

const VitalSignsCard = ({
  observation,
  linkedObservations = [],
  onEdit,
  onDelete,
  deleting = false,
}) => {
  const vitalItems = isVitalSignsObservation(observation)
    ? getVitalSignItems(observation)
    : [];

  const notes = getObservationNotes(observation);

  const hasVitals = vitalItems.length > 0;
  const hasLabs = linkedObservations.length > 0;

  return (
    <View style={styles.recordCard}>
      <View style={styles.recordHeader}>
        <View style={styles.recordIcon}>
          {hasVitals ? (
            <Activity size={19} color={colors.primary} />
          ) : (
            <FileText size={19} color={colors.primary} />
          )}
        </View>

        <View style={styles.recordHeaderInfo}>
          <Text style={styles.recordTitle}>
            {hasVitals ? 'Vital Signs' : 'Laboratory Results'}
          </Text>

          <Text style={styles.recordDate}>
            {formatDate(getObservationDate(observation))}
          </Text>
        </View>

        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>
            {getLabStatusLabel(observation?.status)}
          </Text>
        </View>
      </View>

      {hasVitals && (
        <View style={styles.vitalGrid}>
          {vitalItems.map((item, index) => (
            <View
              key={`${item.label}-${index}`}
              style={styles.vitalTile}
            >
              <Text style={styles.vitalLabel}>{item.label}</Text>
              <Text style={styles.vitalValue}>{item.value}</Text>
            </View>
          ))}
        </View>
      )}

      {hasLabs && (
        <View style={styles.groupSection}>
          <View style={styles.groupSectionHeader}>
            <Text style={styles.groupSectionTitle}>
              Laboratory Results
            </Text>

            <Text style={styles.labCount}>
              {linkedObservations.length}
            </Text>
          </View>

          <View style={styles.labResultsList}>
            {linkedObservations.map(lab => {
              const statusColor = getStatusColor(lab.status);

              return (
                <View key={lab.id} style={styles.labResultItem}>
                  <View style={styles.labResultHeader}>
                    <Text style={styles.labResultTitle}>
                      {getObservationTitle(lab)}
                    </Text>

                    <View
                      style={[
                        styles.labStatusBadge,
                        { backgroundColor: `${statusColor}18` },
                      ]}
                    >
                      <Text
                        style={[
                          styles.labStatusText,
                          { color: statusColor },
                        ]}
                      >
                        {getLabStatusLabel(lab.status)}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.labResultValue}>
                    {getLabResultValue(lab)}
                  </Text>

                  {getObservationNotes(lab) ? (
                    <Text style={styles.labResultNotes}>
                      {getObservationNotes(lab)}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      )}

      {notes ? (
        <View style={styles.observationNotes}>
          <Text style={styles.notesLabel}>Clinical Notes</Text>
          <Text style={styles.notesText}>{notes}</Text>
        </View>
      ) : null}

      {!hasVitals && !hasLabs && (
        <Text style={styles.emptyRecordText}>
          No measurements or linked results are available.
        </Text>
      )}

      <View style={styles.observationActions}>
        <Pressable
          style={styles.editObservationButton}
          onPress={onEdit}
          disabled={deleting}
        >
          <Pencil size={16} color={colors.primary} />
          <Text style={styles.editObservationButtonText}>Edit</Text>
        </Pressable>

        <Pressable
          style={styles.deleteObservationButton}
          onPress={onDelete}
          disabled={deleting}
        >
          {deleting ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            <Trash2 size={16} color={colors.danger} />
          )}

          <Text style={styles.deleteObservationButtonText}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

// -----------------------------------------------------------------------------
// Standalone observation card
// -----------------------------------------------------------------------------

const ObservationCard = ({ observation }) => {
  const notes = getObservationNotes(observation);

  return (
    <View style={styles.recordCard}>
      <View style={styles.recordHeader}>
        <View style={styles.recordIcon}>
          <FileText size={19} color={colors.primary} />
        </View>

        <View style={styles.recordHeaderInfo}>
          <Text style={styles.recordTitle}>
            {getObservationTitle(observation)}
          </Text>

          <Text style={styles.recordDate}>
            {formatDate(getObservationDate(observation))}
          </Text>
        </View>

        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>
            {getLabStatusLabel(observation?.status)}
          </Text>
        </View>
      </View>

      <Text style={styles.observationValue}>
        {getObservationValue(observation)}
      </Text>

      {notes ? (
        <View style={styles.observationNotes}>
          <Text style={styles.notesLabel}>Notes</Text>
          <Text style={styles.notesText}>{notes}</Text>
        </View>
      ) : null}
    </View>
  );
};

// -----------------------------------------------------------------------------
// Condition card
// -----------------------------------------------------------------------------

const ConditionCard = ({
  condition,
  onEdit,
  onDelete,
  deleting = false,
}) => {
  const clinicalStatus = getConditionClinicalStatus(condition);
  const verificationStatus = getConditionVerificationStatus(condition);
  const notes = getConditionNotes(condition);
  const statusColor = getStatusColor(clinicalStatus);

  return (
    <View style={styles.recordCard}>
      <View style={styles.recordHeader}>
        <View style={styles.recordIcon}>
          <ClipboardList size={19} color={colors.primary} />
        </View>

        <View style={styles.recordHeaderInfo}>
          <Text style={styles.recordTitle}>
            {getConditionTitle(condition)}
          </Text>

          <Text style={styles.recordDate}>
            {formatDate(getConditionDate(condition))}
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: `${statusColor}18` },
          ]}
        >
          <Text style={[styles.statusText, { color: statusColor }]}>
            {clinicalStatus}
          </Text>
        </View>
      </View>

      {(getConditionCategory(condition) ||
        getConditionSeverity(condition) ||
        verificationStatus) ? (
        <>
          <View style={styles.recordDivider} />

          {getConditionCategory(condition) ? (
            <View style={styles.recordDetailRow}>
              <Text style={styles.detailLabel}>Category</Text>
              <Text style={styles.detailValue}>
                {getConditionCategory(condition)}
              </Text>
            </View>
          ) : null}

          {getConditionSeverity(condition) ? (
            <View style={styles.recordDetailRow}>
              <Text style={styles.detailLabel}>Severity</Text>
              <Text style={styles.detailValue}>
                {getConditionSeverity(condition)}
              </Text>
            </View>
          ) : null}

          {verificationStatus ? (
            <View style={styles.recordDetailRow}>
              <Text style={styles.detailLabel}>Verification</Text>
              <Text style={styles.detailValue}>
                {verificationStatus}
              </Text>
            </View>
          ) : null}
        </>
      ) : null}

      {notes ? (
        <View style={styles.observationNotes}>
          <Text style={styles.notesLabel}>Clinical Notes</Text>
          <Text style={styles.notesText}>{notes}</Text>
        </View>
      ) : null}

      <View style={styles.observationActions}>
        <Pressable
          style={styles.editObservationButton}
          onPress={onEdit}
          disabled={deleting}
        >
          <Pencil size={16} color={colors.primary} />
          <Text style={styles.editObservationButtonText}>Edit</Text>
        </Pressable>

        <Pressable
          style={styles.deleteObservationButton}
          onPress={onDelete}
          disabled={deleting}
        >
          {deleting ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            <Trash2 size={16} color={colors.danger} />
          )}

          <Text style={styles.deleteObservationButtonText}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

// -----------------------------------------------------------------------------
// Medication Request card
// -----------------------------------------------------------------------------

const MedicationRequestCard = ({
  medicationRequest,
  onEdit,
  onDelete,
  deleting = false,
}) => {
  const status = medicationRequest?.status ?? 'unknown';
  const statusColor = getStatusColor(status);
  const dosage = getMedicationDosage(medicationRequest);
  const quantity = getMedicationQuantity(medicationRequest);

  const authoredDate = getMedicationDate(medicationRequest);

  const validityPeriod =
    medicationRequest?.dispenseRequest?.validityPeriod;

  return (
    <View style={styles.recordCard}>
      <View style={styles.recordHeader}>
        <View style={styles.recordIcon}>
          <Pill size={19} color={colors.primary} />
        </View>

        <View style={styles.recordHeaderInfo}>
          <Text style={styles.recordTitle}>
            {getMedicationName(medicationRequest)}
          </Text>

          <Text style={styles.recordDate}>
            {formatDate(authoredDate)}
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            { backgroundColor: `${statusColor}18` },
          ]}
        >
          <Text style={[styles.statusText, { color: statusColor }]}>
            {getMedicationStatus(status)}
          </Text>
        </View>
      </View>

      <View style={styles.recordDivider} />

      {dosage ? (
        <View style={styles.medicationDetail}>
          <Text style={styles.detailLabel}>Dosage Instructions</Text>
          <Text style={styles.medicationDetailValue}>{dosage}</Text>
        </View>
      ) : null}

      {medicationRequest?.intent ? (
        <View style={styles.recordDetailRow}>
          <Text style={styles.detailLabel}>Intent</Text>
          <Text style={styles.detailValue}>
            {medicationRequest.intent}
          </Text>
        </View>
      ) : null}

      {medicationRequest?.priority ? (
        <View style={styles.recordDetailRow}>
          <Text style={styles.detailLabel}>Priority</Text>
          <Text style={styles.detailValue}>
            {medicationRequest.priority}
          </Text>
        </View>
      ) : null}

      {quantity ? (
        <View style={styles.recordDetailRow}>
          <Text style={styles.detailLabel}>Quantity</Text>
          <Text style={styles.detailValue}>{quantity}</Text>
        </View>
      ) : null}

      {validityPeriod?.start || validityPeriod?.end ? (
        <View style={styles.recordDetailRow}>
          <Text style={styles.detailLabel}>Prescription Period</Text>
          <Text style={styles.detailValue}>
            {validityPeriod.start
              ? formatDate(validityPeriod.start)
              : 'Not specified'}
            {' – '}
            {validityPeriod.end
              ? formatDate(validityPeriod.end)
              : 'Ongoing'}
          </Text>
        </View>
      ) : null}

      {medicationRequest?.reasonCode?.length ? (
        <View style={styles.observationNotes}>
          <Text style={styles.notesLabel}>Reason</Text>
          <Text style={styles.notesText}>
            {medicationRequest.reasonCode
              .map(reason =>
                reason.text ?? reason.coding?.[0]?.display
              )
              .filter(Boolean)
              .join(', ')}
          </Text>
        </View>
      ) : null}

      {/* Medication Request actions */}
      <View style={styles.observationActions}>
        <Pressable
          style={styles.editObservationButton}
          onPress={onEdit}
          disabled={deleting}
        >
          <Pencil size={16} color={colors.primary} />
          <Text style={styles.editObservationButtonText}>Edit</Text>
        </Pressable>

        <Pressable
          style={styles.deleteObservationButton}
          onPress={onDelete}
          disabled={deleting}
        >
          {deleting ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            <Trash2 size={16} color={colors.danger} />
          )}

          <Text style={styles.deleteObservationButtonText}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

// -----------------------------------------------------------------------------
// Pagination
// -----------------------------------------------------------------------------

const ShowMoreControls = ({
  visibleCount,
  totalCount,
  onShowMore,
  onShowLess,
}) => {
  if (totalCount <= 1) return null;

  const hasMore = visibleCount < totalCount;
  const isExpanded = visibleCount > 1;

  if (!hasMore && !isExpanded) return null;

  return (
    <View style={styles.paginationControls}>
      {hasMore ? (
        <Pressable
          style={styles.paginationButton}
          onPress={onShowMore}
        >
          <Text style={styles.paginationButtonText}>
            Show more ({totalCount - visibleCount} remaining)
          </Text>
        </Pressable>
      ) : null}

      {isExpanded ? (
        <Pressable
          style={styles.paginationButton}
          onPress={onShowLess}
        >
          <Text style={styles.paginationButtonText}>Show less</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

// -----------------------------------------------------------------------------
// Empty section
// -----------------------------------------------------------------------------

const EmptySection = ({ icon: Icon, title, description }) => (
  <View style={styles.emptyCard}>
    <View style={styles.emptyIcon}>
      <Icon size={22} color={colors.textSecondary} />
    </View>

    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyDescription}>{description}</Text>
  </View>
);

// -----------------------------------------------------------------------------
// Add action menu
// -----------------------------------------------------------------------------

const ClinicalActionMenu = ({
  visible,
  onClose,
  onSelect,
}) => (
  <Modal
    visible={visible}
    transparent
    animationType="slide"
    onRequestClose={onClose}
  >
    <Pressable
      style={styles.modalOverlay}
      onPress={onClose}
    >
      <Pressable
        style={styles.actionSheet}
        onPress={event => event.stopPropagation()}
      >
        <View style={styles.modalHandle} />

        <View style={styles.modalHeader}>
          <View>
            <Text style={styles.modalTitle}>
              Add to Clinical History
            </Text>

            <Text style={styles.modalSubtitle}>
              Select the type of clinical record
            </Text>
          </View>

          <Pressable
            style={styles.closeButton}
            onPress={onClose}
            hitSlop={8}
          >
            <X size={20} color={colors.textSecondary} />
          </Pressable>
        </View>

        {clinicalActions.map(action => {
          const Icon = action.icon;

          return (
            <Pressable
              key={action.key}
              style={styles.actionItem}
              onPress={() => onSelect(action)}
            >
              <View style={styles.actionIcon}>
                <Icon size={21} color={colors.primary} />
              </View>

              <View style={styles.actionInfo}>
                <Text style={styles.actionTitle}>
                  {action.title}
                </Text>

                <Text style={styles.actionDescription}>
                  {action.description}
                </Text>
              </View>

              <ChevronRight size={19} color={colors.textLight} />
            </Pressable>
          );
        })}
      </Pressable>
    </Pressable>
  </Modal>
);

// -----------------------------------------------------------------------------
// Main Clinical History screen
// -----------------------------------------------------------------------------

export default function ClinicalHistoryScreen() {
  const { id } = useLocalSearchParams();

  const patientId = Array.isArray(id) ? id[0] : id;

  const [actionMenuVisible, setActionMenuVisible] = useState(false);

  const [deletingObservationId, setDeletingObservationId] = useState(null);
  const [deletingEncounterId, setDeletingEncounterId] = useState(null);
  const [deletingConditionId, setDeletingConditionId] = useState(null);
  const [deletingMedicationRequestId, setDeletingMedicationRequestId] =
    useState(null);

  const [visibleCounts, setVisibleCounts] = useState({
    encounters: 1,
    conditions: 1,
    medicationRequests: 1,
    recordings: 1,
    observations: 1,
  });

  // ---------------------------------------------------------------------------
  // Pagination handlers
  // ---------------------------------------------------------------------------

  const showMore = key => {
    setVisibleCounts(previous => ({
      ...previous,
      [key]: (previous[key] ?? 1) + 5,
    }));
  };

  const showLess = key => {
    setVisibleCounts(previous => ({
      ...previous,
      [key]: 1,
    }));
  };

  // ---------------------------------------------------------------------------
  // Mutations
  // ---------------------------------------------------------------------------

  const deleteObservation = useDeleteObservation();
  const deleteEncounter = useDeleteEncounter(patientId);
  const deleteCondition = useDeleteCondition(patientId);
  const deleteMedicationRequest = useDeleteMedicationRequest(patientId);

  // ---------------------------------------------------------------------------
  // Patient query
  // ---------------------------------------------------------------------------

  const {
    data: patientData,
    isLoading: patientLoading,
    isError: patientError,
    error: patientQueryError,
    refetch: refetchPatient,
  } = usePatient(patientId);

  // ---------------------------------------------------------------------------
  // Encounter query
  // ---------------------------------------------------------------------------

  const {
    data: encounterData,
    isLoading: encountersLoading,
    isError: encountersError,
    error: encountersQueryError,
    refetch: refetchEncounters,
  } = usePatientEncounters(patientId);

  // ---------------------------------------------------------------------------
  // Condition query
  // ---------------------------------------------------------------------------

  const {
    data: conditionData,
    isLoading: conditionsLoading,
    isError: conditionsError,
    error: conditionsQueryError,
    refetch: refetchConditions,
  } = usePatientConditions(patientId);

  // ---------------------------------------------------------------------------
  // Observation query
  // ---------------------------------------------------------------------------

  const {
    data: observationData,
    isLoading: observationsLoading,
    isError: observationsError,
    error: observationsQueryError,
    refetch: refetchObservations,
  } = usePatientObservations(patientId);

  // ---------------------------------------------------------------------------
  // Medication Request query
  // ---------------------------------------------------------------------------

  const {
    data: medicationRequestData,
    isLoading: medicationRequestsLoading,
    isError: medicationRequestsError,
    error: medicationRequestsQueryError,
    refetch: refetchMedicationRequests,
  } = usePatientMedicationRequests(patientId);

  // ---------------------------------------------------------------------------
  // Query error diagnostics
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const queries = {
      Patient: patientQueryError,
      Encounters: encountersQueryError,
      Conditions: conditionsQueryError,
      Observations: observationsQueryError,
      MedicationRequests: medicationRequestsQueryError,
    };

    Object.entries(queries).forEach(([name, error]) => {
      if (error) {
        console.error(`[Clinical History] ${name} query failed:`, {
          status: error?.response?.status,
          url: error?.config?.url,
          message:
            error?.response?.data?.message ?? error?.message,
          response: error?.response?.data,
        });
      }
    });
  }, [
    patientQueryError,
    encountersQueryError,
    conditionsQueryError,
    observationsQueryError,
    medicationRequestsQueryError,
  ]);

  // ---------------------------------------------------------------------------
  // Patient data
  // ---------------------------------------------------------------------------

  const patient = useMemo(
    () => getPatientResource(patientData),
    [patientData]
  );

  const patientName = useMemo(
    () => getPatientName(patient),
    [patient]
  );

  // ---------------------------------------------------------------------------
  // Resource collections
  // ---------------------------------------------------------------------------

  const encounters = useMemo(
    () => getBundleResources(encounterData, 'Encounter'),
    [encounterData]
  );

  const observations = useMemo(
    () => getBundleResources(observationData, 'Observation'),
    [observationData]
  );

  const conditions = useMemo(
    () => getBundleResources(conditionData, 'Condition'),
    [conditionData]
  );

  const medicationRequests = useMemo(
    () =>
      getBundleResources(
        medicationRequestData,
        'MedicationRequest'
      ),
    [medicationRequestData]
  );

  const vitalSigns = useMemo(
    () => observations.filter(isClinicalRecordingObservation),
    [observations]
  );

  // ---------------------------------------------------------------------------
  // Linked laboratory observations
  // ---------------------------------------------------------------------------

  const linkedLabIds = useMemo(() => {
    const ids = new Set();

    observations.forEach(observation => {
      getHasMemberIds(observation).forEach(id => ids.add(id));
    });

    return ids;
  }, [observations]);

  const otherObservations = useMemo(
    () =>
      observations.filter(observation => {
        if (isClinicalRecordingObservation(observation)) {
          return false;
        }

        if (observation.id && linkedLabIds.has(observation.id)) {
          return false;
        }

        return true;
      }),
    [observations, linkedLabIds]
  );

  // ---------------------------------------------------------------------------
  // Sorted records
  // ---------------------------------------------------------------------------

  const sortedEncounters = useMemo(
    () =>
      [...encounters].sort(
        (a, b) =>
          new Date(getEncounterDate(b) || 0).getTime() -
          new Date(getEncounterDate(a) || 0).getTime()
      ),
    [encounters]
  );

  const sortedConditions = useMemo(
    () =>
      [...conditions].sort(
        (a, b) =>
          new Date(getConditionDate(b) || 0).getTime() -
          new Date(getConditionDate(a) || 0).getTime()
      ),
    [conditions]
  );

  const sortedMedicationRequests = useMemo(
    () =>
      [...medicationRequests].sort(
        (a, b) =>
          new Date(getMedicationDate(b) || 0).getTime() -
          new Date(getMedicationDate(a) || 0).getTime()
      ),
    [medicationRequests]
  );

  const sortedVitalSigns = useMemo(
    () =>
      [...vitalSigns].sort(
        (a, b) =>
          new Date(getObservationDate(b) || 0).getTime() -
          new Date(getObservationDate(a) || 0).getTime()
      ),
    [vitalSigns]
  );

  const sortedOtherObservations = useMemo(
    () =>
      [...otherObservations].sort(
        (a, b) =>
          new Date(getObservationDate(b) || 0).getTime() -
          new Date(getObservationDate(a) || 0).getTime()
      ),
    [otherObservations]
  );

  // ---------------------------------------------------------------------------
  // Loading and refresh
  // ---------------------------------------------------------------------------

  const isLoading =
    patientLoading ||
    encountersLoading ||
    conditionsLoading ||
    observationsLoading ||
    medicationRequestsLoading;

  const handleRefresh = () => {
    refetchPatient();
    refetchEncounters();
    refetchConditions();
    refetchObservations();
    refetchMedicationRequests();
  };

  // ---------------------------------------------------------------------------
  // Add action navigation
  // ---------------------------------------------------------------------------

  const handleActionSelect = action => {
    setActionMenuVisible(false);

    router.push(
      `/(app)/patients/clinical-history/${action.route}/${patientId}`
    );
  };

  // ---------------------------------------------------------------------------
  // Encounter editing
  // ---------------------------------------------------------------------------

  const handleEditEncounter = encounter => {
    if (!encounter?.id) return;

    router.push({
      pathname:
        '/(app)/patients/clinical-history/encounters/edit/[id]',
      params: {
        id: encounter.id,
        patientId,
      },
    });
  };

  // ---------------------------------------------------------------------------
  // Encounter deletion
  // ---------------------------------------------------------------------------

  const handleDeleteEncounter = encounter => {
    if (!encounter?.id) return;

    Alert.alert(
      'Delete encounter?',
      'This will permanently remove this encounter from the patient’s clinical history. This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingEncounterId(encounter.id);

            try {
              await deleteEncounter.mutateAsync(encounter.id);

              await refetchEncounters();

              Alert.alert(
                'Deleted',
                'The encounter has been deleted.'
              );
            } catch (error) {
              console.error('Unable to delete encounter:', error);

              Alert.alert(
                'Delete failed',
                error?.response?.data?.message ??
                  'The encounter could not be deleted. Please refresh and try again.'
              );

              await refetchEncounters();
            } finally {
              setDeletingEncounterId(null);
            }
          },
        },
      ]
    );
  };

  // ---------------------------------------------------------------------------
  // Condition editing
  // ---------------------------------------------------------------------------

  const handleEditCondition = condition => {
    if (!condition?.id) return;

    router.push({
      pathname:
        '/(app)/patients/clinical-history/conditions/edit/[id]',
      params: {
        id: condition.id,
        patientId,
      },
    });
  };

  // ---------------------------------------------------------------------------
  // Condition deletion
  // ---------------------------------------------------------------------------

  const handleDeleteCondition = condition => {
    if (!condition?.id) return;

    Alert.alert(
      'Delete condition?',
      'This will permanently remove this condition from the patient’s clinical history. This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingConditionId(condition.id);

            try {
              await deleteCondition.mutateAsync(condition.id);

              await refetchConditions();

              Alert.alert(
                'Deleted',
                'The condition has been deleted.'
              );
            } catch (error) {
              console.error('Unable to delete condition:', error);

              Alert.alert(
                'Delete failed',
                error?.response?.data?.message ??
                  'The condition could not be deleted. Please refresh and try again.'
              );

              await refetchConditions();
            } finally {
              setDeletingConditionId(null);
            }
          },
        },
      ]
    );
  };

  // ---------------------------------------------------------------------------
  // Medication Request editing
  // ---------------------------------------------------------------------------

  const handleEditMedicationRequest = medicationRequest => {
    if (!medicationRequest?.id) return;

    router.push({
      pathname:
        '/(app)/patients/clinical-history/medication-requests/edit/[id]',
      params: {
        id: medicationRequest.id,
        patientId,
      },
    });
  };

  // ---------------------------------------------------------------------------
  // Medication Request deletion
  // ---------------------------------------------------------------------------

  const handleDeleteMedicationRequest = medicationRequest => {
    if (!medicationRequest?.id) return;

    const versionId = medicationRequest?.meta?.versionId;

    if (!versionId) {
      Alert.alert(
        'Unable to delete',
        'The medication request version could not be identified. Please refresh the clinical history and try again.'
      );
      return;
    }

    Alert.alert(
      'Delete medication request?',
      'This will permanently remove this medication request from the patient’s clinical history. This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingMedicationRequestId(medicationRequest.id);

            try {
              await deleteMedicationRequest.mutateAsync({
                id: medicationRequest.id,
                versionId,
              });

              await refetchMedicationRequests();

              Alert.alert(
                'Deleted',
                'The medication request has been deleted.'
              );
            } catch (error) {
              console.error(
                'Unable to delete medication request:',
                error
              );

              Alert.alert(
                'Delete failed',
                error?.response?.data?.message ??
                  'The medication request could not be deleted. Please refresh and try again.'
              );

              await refetchMedicationRequests();
            } finally {
              setDeletingMedicationRequestId(null);
            }
          },
        },
      ]
    );
  };

  // ---------------------------------------------------------------------------
  // Clinical recording editing
  // ---------------------------------------------------------------------------

  const handleEditClinicalRecording = observation => {
    if (!observation?.id) return;

    router.push({
      pathname:
        `/(app)/patients/clinical-history/observations/edit/${observation.id}`,
      params: { patientId },
    });
  };

  // ---------------------------------------------------------------------------
  // Clinical recording deletion
  // ----------------------------------------------------------------------------

  const handleDeleteClinicalRecording = observation => {
    if (!observation?.id) return;

    const linkedIds = [...new Set(getHasMemberIds(observation))];

    const linkedCount = linkedIds.length;

    const message = linkedCount
      ? `This will remove this clinical recording and its ${linkedCount} linked laboratory result${linkedCount === 1 ? '' : 's'} from the patient's clinical history. This action cannot be undone.`
      : 'This will remove this clinical recording from the patient’s clinical history. This action cannot be undone.';

    Alert.alert(
      'Delete clinical recording?',
      message,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingObservationId(observation.id);

            try {
              // Delete linked laboratory Observations first.
              for (const linkedId of linkedIds) {
                await deleteObservation.mutateAsync(linkedId);
              }

              // Delete the parent clinical recording last.
              await deleteObservation.mutateAsync(observation.id);

              await refetchObservations();

              Alert.alert(
                'Deleted',
                'The clinical recording has been deleted.'
              );
            } catch (error) {
              console.error(
                'Unable to delete clinical recording:',
                error
              );

              Alert.alert(
                'Delete failed',
                error?.response?.data?.message ??
                  'The clinical recording could not be completely deleted. Please refresh and try again.'
              );

              await refetchObservations();
            } finally {
              setDeletingObservationId(null);
            }
          },
        },
      ]
    );
  };

  // ---------------------------------------------------------------------------
  // Loading screen
  // ---------------------------------------------------------------------------

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color={colors.primary}
        />

        <Text style={styles.loadingText}>
          Loading clinical history...
        </Text>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Patient error screen
  // ---------------------------------------------------------------------------

  if (patientError || !patient) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>
          Unable to load patient information.
        </Text>

        <Pressable
          style={styles.retryButton}
          onPress={() => refetchPatient()}
        >
          <Text style={styles.retryButtonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  const hasErrors =
    encountersError ||
    conditionsError ||
    observationsError ||
    medicationRequestsError;

  // ---------------------------------------------------------------------------
  // Main screen
  // ---------------------------------------------------------------------------

  return (
    <View style={styles.container}>
      <AppHeader
        title="Clinical History"
        subtitle={patientName}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Patient summary */}
        <View style={styles.patientCard}>
          <View style={styles.patientAvatar}>
            <Text style={styles.patientAvatarText}>
              {patientName.charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.patientInfo}>
            <Text style={styles.patientName}>{patientName}</Text>

            <Text style={styles.patientSubtitle}>
              Patient Clinical Records
            </Text>
          </View>

          <View style={styles.patientSummaryIcon}>
            <CalendarDays size={20} color={colors.primary} />
          </View>
        </View>

        {/* Summary */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>
              {encounters.length}
            </Text>
            <Text style={styles.summaryLabel}>Encounters</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>
              {conditions.length}
            </Text>
            <Text style={styles.summaryLabel}>Conditions</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>
              {medicationRequests.length}
            </Text>
            <Text style={styles.summaryLabel}>
              Medication Requests
            </Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>
              {vitalSigns.length}
            </Text>
            <Text style={styles.summaryLabel}>
              Clinical Records
            </Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>
              {otherObservations.length}
            </Text>
            <Text style={styles.summaryLabel}>Other Records</Text>
          </View>
        </View>

        {hasErrors && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>
              Some clinical records could not be loaded. Pull down to refresh.
            </Text>
          </View>
        )}

        {/* ----------------------------------------------------------------- */}
        {/* Encounters */}
        {/* ----------------------------------------------------------------- */}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeading}>
              <Stethoscope size={19} color={colors.primary} />
              <Text style={styles.sectionTitle}>Encounters</Text>
            </View>

            <Text style={styles.sectionCount}>
              {encounters.length}
            </Text>
          </View>

          {sortedEncounters.length ? (
            <>
              {sortedEncounters
                .slice(0, visibleCounts.encounters)
                .map(encounter => (
                  <EncounterCard
                    key={encounter.id}
                    encounter={encounter}
                    onEdit={() => handleEditEncounter(encounter)}
                    onDelete={() => handleDeleteEncounter(encounter)}
                    deleting={
                      deletingEncounterId === encounter.id
                    }
                  />
                ))}

              <ShowMoreControls
                visibleCount={Math.min(
                  visibleCounts.encounters,
                  sortedEncounters.length
                )}
                totalCount={sortedEncounters.length}
                onShowMore={() => showMore('encounters')}
                onShowLess={() => showLess('encounters')}
              />
            </>
          ) : (
            <EmptySection
              icon={Stethoscope}
              title="No encounters yet"
              description="Patient visits and clinical encounters will appear here."
            />
          )}
        </View>

        {/* ----------------------------------------------------------------- */}
        {/* Conditions */}
        {/* ----------------------------------------------------------------- */}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeading}>
              <ClipboardList size={19} color={colors.primary} />
              <Text style={styles.sectionTitle}>Conditions</Text>
            </View>

            <Text style={styles.sectionCount}>
              {conditions.length}
            </Text>
          </View>

          {sortedConditions.length ? (
            <>
              {sortedConditions
                .slice(0, visibleCounts.conditions)
                .map(condition => (
                  <ConditionCard
                    key={condition.id}
                    condition={condition}
                    onEdit={() => handleEditCondition(condition)}
                    onDelete={() => handleDeleteCondition(condition)}
                    deleting={
                      deletingConditionId === condition.id
                    }
                  />
                ))}

              <ShowMoreControls
                visibleCount={Math.min(
                  visibleCounts.conditions,
                  sortedConditions.length
                )}
                totalCount={sortedConditions.length}
                onShowMore={() => showMore('conditions')}
                onShowLess={() => showLess('conditions')}
              />
            </>
          ) : (
            <EmptySection
              icon={ClipboardList}
              title="No conditions recorded"
              description="Diagnoses and clinical conditions recorded for this patient will appear here."
            />
          )}
        </View>

        {/* ----------------------------------------------------------------- */}
        {/* Medication Requests */}
        {/* ----------------------------------------------------------------- */}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeading}>
              <Pill size={19} color={colors.primary} />
              <Text style={styles.sectionTitle}>
                Medication Requests
              </Text>
            </View>

            <Text style={styles.sectionCount}>
              {medicationRequests.length}
            </Text>
          </View>

          {sortedMedicationRequests.length ? (
            <>
              {sortedMedicationRequests
                .slice(0, visibleCounts.medicationRequests)
                .map(medicationRequest => (
                  <MedicationRequestCard
                    key={medicationRequest.id}
                    medicationRequest={medicationRequest}
                    onEdit={() =>
                      handleEditMedicationRequest(medicationRequest)
                    }
                    onDelete={() =>
                      handleDeleteMedicationRequest(medicationRequest)
                    }
                    deleting={
                      deletingMedicationRequestId ===
                      medicationRequest.id
                    }
                  />
                ))}

              <ShowMoreControls
                visibleCount={Math.min(
                  visibleCounts.medicationRequests,
                  sortedMedicationRequests.length
                )}
                totalCount={sortedMedicationRequests.length}
                onShowMore={() => showMore('medicationRequests')}
                onShowLess={() => showLess('medicationRequests')}
              />
            </>
          ) : (
            <EmptySection
              icon={Pill}
              title="No medication requests yet"
              description="Medication prescriptions created for this patient will appear here."
            />
          )}
        </View>

        {/* ----------------------------------------------------------------- */}
        {/* Clinical Recordings */}
        {/* ----------------------------------------------------------------- */}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeading}>
              <Activity size={19} color={colors.primary} />
              <Text style={styles.sectionTitle}>
                Clinical Recordings
              </Text>
            </View>

            <Text style={styles.sectionCount}>
              {vitalSigns.length}
            </Text>
          </View>

          {sortedVitalSigns.length ? (
            <>
              {sortedVitalSigns
                .slice(0, visibleCounts.recordings)
                .map(observation => {
                  const memberIds = new Set(
                    getHasMemberIds(observation)
                  );

                  const linkedObservations = observations
                    .filter(
                      item =>
                        item.id &&
                        memberIds.has(item.id)
                    )
                    .sort(
                      (a, b) =>
                        new Date(
                          getObservationDate(a) || 0
                        ).getTime() -
                        new Date(
                          getObservationDate(b) || 0
                        ).getTime()
                    );

                  return (
                    <VitalSignsCard
                      key={observation.id}
                      observation={observation}
                      linkedObservations={linkedObservations}
                      onEdit={() =>
                        handleEditClinicalRecording(observation)
                      }
                      onDelete={() =>
                        handleDeleteClinicalRecording(observation)
                      }
                      deleting={
                        deletingObservationId === observation.id
                      }
                    />
                  );
                })}

              <ShowMoreControls
                visibleCount={Math.min(
                  visibleCounts.recordings,
                  sortedVitalSigns.length
                )}
                totalCount={sortedVitalSigns.length}
                onShowMore={() => showMore('recordings')}
                onShowLess={() => showLess('recordings')}
              />
            </>
          ) : (
            <EmptySection
              icon={Activity}
              title="No clinical recordings yet"
              description="Vital signs and grouped laboratory results will appear here."
            />
          )}
        </View>

        {/* ----------------------------------------------------------------- */}
        {/* Other Observations */}
        {/* ----------------------------------------------------------------- */}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeading}>
              <FileText size={19} color={colors.primary} />
              <Text style={styles.sectionTitle}>
                Other Observations
              </Text>
            </View>

            <Text style={styles.sectionCount}>
              {otherObservations.length}
            </Text>
          </View>

          {sortedOtherObservations.length ? (
            <>
              {sortedOtherObservations
                .slice(0, visibleCounts.observations)
                .map(observation => (
                  <ObservationCard
                    key={observation.id}
                    observation={observation}
                  />
                ))}

              <ShowMoreControls
                visibleCount={Math.min(
                  visibleCounts.observations,
                  sortedOtherObservations.length
                )}
                totalCount={sortedOtherObservations.length}
                onShowMore={() => showMore('observations')}
                onShowLess={() => showLess('observations')}
              />
            </>
          ) : (
            <EmptySection
              icon={FileText}
              title="No other observations"
              description="Other clinical observations will appear here."
            />
          )}
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Floating add button */}
      <Pressable
        style={styles.fab}
        onPress={() => setActionMenuVisible(true)}
      >
        <Plus size={27} color={colors.white} />
      </Pressable>

      <ClinicalActionMenu
        visible={actionMenuVisible}
        onClose={() => setActionMenuVisible(false)}
        onSelect={handleActionSelect}
      />
    </View>
  );
}

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl * 2,
  },

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: spacing.md,
  },

  loadingText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
  },

  errorText: {
    color: colors.danger,
    fontSize: typography.sizes.md,
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 10,
  },

  retryButtonText: {
    color: colors.white,
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },

  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.md,
  },

  patientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },

  patientAvatarText: {
    color: colors.primary,
    fontSize: typography.sizes.xl,
    fontWeight: '700',
  },

  patientInfo: {
    flex: 1,
  },

  patientName: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },

  patientSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: 3,
  },

  patientSummaryIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },

  summaryCard: {
    flexBasis: '48%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },

  summaryValue: {
    color: colors.primary,
    fontSize: typography.sizes.xxl,
    fontWeight: '700',
  },

  summaryLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: 3,
    textAlign: 'center',
  },

  errorBanner: {
    backgroundColor: colors.dangerLight,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.md,
  },

  errorBannerText: {
    color: colors.danger,
    fontSize: typography.sizes.sm,
  },

  section: {
    marginBottom: spacing.lg,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: typography.sizes.lg,
    fontWeight: '700',
  },

  sectionCount: {
    color: colors.primary,
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },

  paginationControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },

  paginationButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 9,
    backgroundColor: colors.primaryLight,
  },

  paginationButtonText: {
    color: colors.primary,
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },

  recordCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.md,
  },

  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  recordIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  recordHeaderInfo: {
    flex: 1,
  },

  recordTitle: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },

  recordDate: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: 3,
  },

  statusBadge: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: 12,
  },

  statusText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: '600',
  },

  recordDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },

  recordDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    gap: spacing.md,
  },

  detailLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },

  detailValue: {
    flex: 1,
    color: colors.text,
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    textAlign: 'right',
  },

  medicationDetail: {
    marginBottom: spacing.sm,
  },

  medicationDetailValue: {
    color: colors.text,
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    marginTop: spacing.xs,
    lineHeight: 20,
  },

  recordFooter: {
    marginTop: spacing.xs,
  },

  recordReference: {
    color: colors.textLight,
    fontSize: typography.sizes.xs,
  },

  vitalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },

  vitalTile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: spacing.md,
  },

  vitalLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginBottom: spacing.xs,
  },

  vitalValue: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },

  groupSection: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  groupSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },

  groupSectionTitle: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },

  labCount: {
    color: colors.primary,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 12,
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },

  labResultsList: {
    gap: spacing.sm,
  },

  labResultItem: {
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: spacing.md,
  },

  labResultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },

  labResultTitle: {
    flex: 1,
    color: colors.text,
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },

  labStatusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },

  labStatusText: {
    fontSize: typography.sizes.xs,
    fontWeight: '600',
  },

  labResultValue: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
    marginTop: spacing.sm,
  },

  labResultNotes: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: spacing.xs,
    lineHeight: 19,
  },

  observationValue: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
    marginTop: spacing.md,
  },

  observationNotes: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  notesLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },

  notesText: {
    color: colors.text,
    fontSize: typography.sizes.sm,
    lineHeight: 20,
  },

  emptyRecordText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: spacing.md,
  },

  // Shared action styles for Encounter, Condition,
  // Clinical Recording and Medication Request cards.
  observationActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  editObservationButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: 9,
    backgroundColor: colors.primaryLight,
  },

  editObservationButtonText: {
    color: colors.primary,
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },

  deleteObservationButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: 9,
    backgroundColor: colors.dangerLight,
  },

  deleteObservationButtonText: {
    color: colors.danger,
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },

  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.xl,
    alignItems: 'center',
  },

  emptyIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },

  emptyTitle: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
    textAlign: 'center',
  },

  emptyDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: spacing.xs,
  },

  bottomSpacing: {
    height: spacing.xxxl,
  },

  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xl,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },

  actionSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
  },

  modalHandle: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },

  modalTitle: {
    color: colors.text,
    fontSize: typography.sizes.lg,
    fontWeight: '700',
  },

  modalSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: 4,
  },

  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },

  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionInfo: {
    flex: 1,
  },

  actionTitle: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },

  actionDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: 4,
  },
});
