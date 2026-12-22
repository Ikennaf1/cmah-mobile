import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AppHeader from '../../../../../../src/components/layout/AppHeader';
import { useCreateObservation } from '../../../../../../src/hooks/useObservations';
import { usePatient } from '../../../../../../src/hooks/usePatients';
import { colors, spacing, typography } from '../../../../../../src/theme';

const MEASUREMENTS = [
  { key: 'systolic', label: 'Systolic', unit: 'mmHg', placeholder: '120' },
  { key: 'diastolic', label: 'Diastolic', unit: 'mmHg', placeholder: '80' },
  { key: 'temperature', label: 'Temperature', unit: '°C', placeholder: '36.8' },
  { key: 'heartRate', label: 'Heart rate', unit: 'bpm', placeholder: '72' },
  { key: 'respiratoryRate', label: 'Respiratory rate', unit: 'breaths/min', placeholder: '16' },
  { key: 'oxygenSaturation', label: 'Oxygen saturation', unit: '%', placeholder: '98' },
  { key: 'weight', label: 'Weight', unit: 'kg', placeholder: '70' },
  { key: 'height', label: 'Height', unit: 'cm', placeholder: '175' },
];

const COMPONENT_CODES = {
  systolic: { code: '8480-6', display: 'Systolic blood pressure', unit: 'mmHg', ucum: 'mm[Hg]' },
  diastolic: { code: '8462-4', display: 'Diastolic blood pressure', unit: 'mmHg', ucum: 'mm[Hg]' },
  temperature: { code: '8310-5', display: 'Body temperature', unit: '°C', ucum: 'Cel' },
  heartRate: { code: '8867-4', display: 'Heart rate', unit: 'bpm', ucum: '/min' },
  respiratoryRate: { code: '9279-1', display: 'Respiratory rate', unit: 'breaths/min', ucum: '/min' },
  oxygenSaturation: { code: '2708-6', display: 'Oxygen saturation in arterial blood', unit: '%', ucum: '%' },
  weight: { code: '29463-7', display: 'Body weight', unit: 'kg', ucum: 'kg' },
  height: { code: '8302-2', display: 'Body height', unit: 'cm', ucum: 'cm' },
  bmi: { code: '39156-5', display: 'Body mass index', unit: 'kg/m2', ucum: 'kg/m2' },
};

const LAB_STATUSES = [
  { label: 'Registered', value: 'registered' },
  { label: 'Preliminary', value: 'preliminary' },
  { label: 'Final', value: 'final' },
];

const emptyMeasurements = {
  systolic: '',
  diastolic: '',
  temperature: '',
  heartRate: '',
  respiratoryRate: '',
  oxygenSaturation: '',
  weight: '',
  height: '',
};

const createEmptyLab = () => ({
  id: `${Date.now()}-${Math.random()}`,
  testName: '',
  result: '',
  unit: '',
  status: 'final',
  notes: '',
});

const getPatientResource = data => data?.resource ?? data;

const getPatientName = patient => {
  const names = patient?.name ?? [];
  if (!names.length) return 'Patient';

  const name = names.find(item => item.use === 'official') ?? names[0];

  return [...(name.given ?? []), name.family]
    .filter(Boolean)
    .join(' ') || 'Patient';
};

const toNumber = value => {
  if (value === '' || value === null || value === undefined) return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const createComponent = (key, value) => {
  const definition = COMPONENT_CODES[key];

  return {
    code: {
      coding: [{
        system: 'http://loinc.org',
        code: definition.code,
        display: definition.display,
      }],
      text: definition.display,
    },
    valueQuantity: {
      value,
      unit: definition.unit,
      system: 'http://unitsofmeasure.org',
      code: definition.ucum,
    },
  };
};

const validateMeasurements = measurements => {
  const parsed = {};

  for (const [key, value] of Object.entries(measurements)) {
    parsed[key] = toNumber(value);

    if (value.trim() !== '' && parsed[key] === null) {
      return 'Please enter valid numeric values for all vital-sign measurements.';
    }

    if (parsed[key] !== null && parsed[key] <= 0) {
      return 'Vital-sign measurements must be greater than zero.';
    }
  }

  if (
    (measurements.systolic !== '' && measurements.diastolic === '') ||
    (measurements.systolic === '' && measurements.diastolic !== '')
  ) {
    return 'Please enter both systolic and diastolic blood pressure.';
  }

  if (
    parsed.systolic !== null &&
    parsed.diastolic !== null &&
    parsed.systolic <= parsed.diastolic
  ) {
    return 'Systolic pressure should be greater than diastolic pressure.';
  }

  if (parsed.temperature !== null && parsed.temperature > 50) {
    return 'Please enter a valid body temperature in °C.';
  }

  if (parsed.oxygenSaturation !== null && parsed.oxygenSaturation > 100) {
    return 'Oxygen saturation cannot exceed 100%.';
  }

  if (parsed.heartRate !== null && parsed.heartRate > 300) {
    return 'Please enter a valid heart rate.';
  }

  if (parsed.respiratoryRate !== null && parsed.respiratoryRate > 100) {
    return 'Please enter a valid respiratory rate.';
  }

  if (parsed.height !== null && parsed.height > 300) {
    return 'Please enter a valid height in centimetres.';
  }

  if (parsed.weight !== null && parsed.weight > 700) {
    return 'Please enter a valid weight in kilograms.';
  }

  return null;
};

const getCategory = code => ({
  coding: [{
    system: 'http://terminology.hl7.org/CodeSystem/observation-category',
    code,
    display: code === 'vital-signs' ? 'Vital Signs' : 'Laboratory',
  }],
  text: code === 'vital-signs' ? 'Vital Signs' : 'Laboratory',
});

const getReference = observation => ({
  reference: `Observation/${observation.id}`,
  display: observation.code?.text ?? 'Observation',
});

export default function CreateObservationScreen() {
  const { id } = useLocalSearchParams();
  const patientId = Array.isArray(id) ? id[0] : id;

  const {
    data: patientData,
    isLoading: patientLoading,
    isError: patientError,
    refetch: refetchPatient,
  } = usePatient(patientId);

  const createObservation = useCreateObservation(patientId);

  const [measurements, setMeasurements] = useState(emptyMeasurements);
  const [recordedAt, setRecordedAt] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [notes, setNotes] = useState('');

  const [labs, setLabs] = useState([]);
  const [labsExpanded, setLabsExpanded] = useState(false);

  const patient = useMemo(() => getPatientResource(patientData), [patientData]);
  const patientName = useMemo(() => getPatientName(patient), [patient]);

  const bmi = useMemo(() => {
    const weight = toNumber(measurements.weight);
    const height = toNumber(measurements.height);

    if (!weight || !height) return null;

    const heightInMetres = height / 100;
    return weight / (heightInMetres * heightInMetres);
  }, [measurements.weight, measurements.height]);

  const hasVitalMeasurements = Object.values(measurements).some(
    value => value.trim() !== ''
  );

  const updateMeasurement = (key, value) => {
    setMeasurements(previous => ({ ...previous, [key]: value }));
  };

  const updateLab = (labId, key, value) => {
    setLabs(previous =>
      previous.map(lab =>
        lab.id === labId ? { ...lab, [key]: value } : lab
      )
    );
  };

  const addLab = () => {
    setLabsExpanded(true);
    setLabs(previous => [...previous, createEmptyLab()]);
  };

  const removeLab = labId => {
    setLabs(previous => previous.filter(lab => lab.id !== labId));
  };

  const validateLabs = () => {
    for (let index = 0; index < labs.length; index += 1) {
      const lab = labs[index];

      if (!lab.testName.trim()) {
        return `Enter a test name for laboratory result ${index + 1}.`;
      }

      if (!lab.result.trim()) {
        return `Enter a result for ${lab.testName.trim()}.`;
      }

      if (!LAB_STATUSES.some(status => status.value === lab.status)) {
        return `Select a valid status for ${lab.testName.trim()}.`;
      }

      if (
        lab.unit.trim() &&
        Number.isNaN(Number(lab.result.trim())) &&
        lab.result.trim() !== ''
      ) {
        return `A unit cannot be applied to the text result for ${lab.testName.trim()}. Remove the unit or enter a numeric result.`;
      }
    }

    return null;
  };

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS !== 'ios') setShowDatePicker(false);

    if (selectedDate) {
      setRecordedAt(previous => {
        const updated = new Date(previous);
        updated.setFullYear(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          selectedDate.getDate()
        );
        return updated;
      });
    }
  };

  const handleTimeChange = (event, selectedTime) => {
    if (Platform.OS !== 'ios') setShowTimePicker(false);

    if (selectedTime) {
      setRecordedAt(previous => {
        const updated = new Date(previous);
        updated.setHours(
          selectedTime.getHours(),
          selectedTime.getMinutes(),
          0,
          0
        );
        return updated;
      });
    }
  };

  const createLabObservation = async lab => {
    const numericResult = toNumber(lab.result.trim());
    const isNumeric = numericResult !== null;

    const observation = {
      resourceType: 'Observation',
      status: lab.status,
      category: [getCategory('laboratory')],
      code: {
        text: lab.testName.trim(),
      },
      subject: {
        reference: `Patient/${patientId}`,
        display: patientName,
      },
      effectiveDateTime: recordedAt.toISOString(),
      ...(isNumeric
        ? {
            valueQuantity: {
              value: numericResult,
              ...(lab.unit.trim() ? { unit: lab.unit.trim() } : {}),
            },
          }
        : {
            valueString: lab.result.trim(),
          }),
      ...(lab.notes.trim()
        ? { note: [{ text: lab.notes.trim() }] }
        : {}),
    };

    return createObservation.mutateAsync(observation);
  };

  const handleSave = async () => {
    if (!patientId) {
      Alert.alert('Error', 'Patient information is missing.');
      return;
    }

    const measurementError = validateMeasurements(measurements);
    if (measurementError) {
      Alert.alert('Check vital signs', measurementError);
      return;
    }

    const labError = validateLabs();
    if (labError) {
      Alert.alert('Check laboratory results', labError);
      return;
    }

    if (!hasVitalMeasurements && labs.length === 0) {
      Alert.alert(
        'Nothing to save',
        'Enter at least one vital-sign measurement or add a laboratory result.'
      );
      return;
    }

    if (recordedAt > new Date()) {
      Alert.alert(
        'Invalid recording date',
        'The recording date and time cannot be in the future.'
      );
      return;
    }

    const parsed = {};
    Object.entries(measurements).forEach(([key, value]) => {
      parsed[key] = toNumber(value);
    });

    const components = Object.entries(parsed)
      .filter(([, value]) => value !== null)
      .map(([key, value]) => createComponent(key, value));

    if (bmi !== null) {
      components.push(createComponent('bmi', Number(bmi.toFixed(1))));
    }

    try {
      // Save each laboratory result first so that its server-generated
      // Observation ID can be referenced by the parent recording.
      const savedLabs = [];

      for (const lab of labs) {
        const saved = await createLabObservation(lab);

        if (!saved?.id) {
          throw new Error(
            `The server did not return an ID for ${lab.testName}.`
          );
        }

        savedLabs.push(saved);
      }

      const labReferences = savedLabs.map(getReference);

      if (hasVitalMeasurements) {
        const vitalObservation = {
          resourceType: 'Observation',
          status: 'final',
          category: [getCategory('vital-signs')],
          code: {
            coding: [{
              system: 'http://loinc.org',
              code: '85353-1',
              display: 'Vital signs, panel',
            }],
            text: 'Vital Signs',
          },
          subject: {
            reference: `Patient/${patientId}`,
            display: patientName,
          },
          effectiveDateTime: recordedAt.toISOString(),
          component: components,
          ...(labReferences.length ? { hasMember: labReferences } : {}),
          ...(notes.trim() ? { note: [{ text: notes.trim() }] } : {}),
        };

        await createObservation.mutateAsync(vitalObservation);
      } else if (labReferences.length) {
        // Lab-only recording: create a laboratory panel to group its results.
        const labPanel = {
          resourceType: 'Observation',
          status: 'final',
          category: [getCategory('laboratory')],
          code: {
            text: 'Laboratory Results Panel',
          },
          subject: {
            reference: `Patient/${patientId}`,
            display: patientName,
          },
          effectiveDateTime: recordedAt.toISOString(),
          hasMember: labReferences,
          ...(notes.trim() ? { note: [{ text: notes.trim() }] } : {}),
        };

        await createObservation.mutateAsync(labPanel);
      }

      Alert.alert(
        'Recording saved',
        [
          hasVitalMeasurements ? 'Vital signs saved.' : null,
          labs.length
            ? `${labs.length} laboratory result${labs.length === 1 ? '' : 's'} saved.`
            : null,
        ].filter(Boolean).join('\n'),
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error) {
      const message =
        error?.response?.data?.issue?.[0]?.diagnostics ||
        error?.response?.data?.message ||
        error?.message ||
        'Unable to save the clinical recording. Please try again.';

      Alert.alert('Unable to save', message);
    }
  };

  if (patientLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading patient...</Text>
      </View>
    );
  }

  if (patientError || !patient) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>
          Unable to load patient information.
        </Text>
        <Pressable
          onPress={() => {
            if (patientError) refetchPatient();
            else router.back();
          }}
        >
          <Text style={styles.backText}>
            {patientError ? 'Try again' : 'Go back'}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AppHeader
        title="Record Clinical Results"
        subtitle={patientName}
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.patientCard}>
          <View style={styles.patientIcon}>
            <Text style={styles.patientIconText}>
              {patientName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.patientInfo}>
            <Text style={styles.patientName}>{patientName}</Text>
            <Text style={styles.patientSubtitle}>Clinical recording</Text>
          </View>
        </View>

        {/* Vital signs */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Vital Signs</Text>
          <Text style={styles.sectionDescription}>
            Enter the measurements taken. You can leave any measurement blank.
          </Text>

          <Text style={styles.subsectionTitle}>Blood Pressure</Text>
          <Text style={styles.helperText}>
            Enter both systolic and diastolic readings.
          </Text>

          <View style={styles.measurementRow}>
            {MEASUREMENTS.slice(0, 2).map(item => (
              <View key={item.key} style={styles.measurementColumn}>
                <Text style={styles.fieldLabel}>{item.label}</Text>
                <View style={styles.inputWithUnit}>
                  <TextInput
                    style={styles.measurementInput}
                    value={measurements[item.key]}
                    onChangeText={value => updateMeasurement(item.key, value)}
                    placeholder={item.placeholder}
                    placeholderTextColor={colors.textLight}
                    keyboardType="decimal-pad"
                  />
                  <Text style={styles.unitText}>{item.unit}</Text>
                </View>
              </View>
            ))}
          </View>

          <Text style={[styles.subsectionTitle, styles.subsectionSpacing]}>
            Other Measurements
          </Text>

          <View style={styles.measurementGrid}>
            {MEASUREMENTS.slice(2).map(item => (
              <View key={item.key} style={styles.measurementColumn}>
                <Text style={styles.fieldLabel}>{item.label}</Text>
                <View style={styles.inputWithUnit}>
                  <TextInput
                    style={styles.measurementInput}
                    value={measurements[item.key]}
                    onChangeText={value => updateMeasurement(item.key, value)}
                    placeholder={item.placeholder}
                    placeholderTextColor={colors.textLight}
                    keyboardType="decimal-pad"
                  />
                  <Text style={styles.unitText}>{item.unit}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {bmi !== null && (
          <View style={styles.bmiCard}>
            <View>
              <Text style={styles.bmiLabel}>Calculated BMI</Text>
              <Text style={styles.bmiDescription}>
                Based on the entered weight and height
              </Text>
            </View>
            <Text style={styles.bmiValue}>{bmi.toFixed(1)}</Text>
          </View>
        )}

        {/* Optional laboratory results */}
        <View style={styles.section}>
          <Pressable
            style={styles.labSectionHeader}
            onPress={() => setLabsExpanded(previous => !previous)}
          >
            <View style={styles.labSectionHeading}>
              <Text style={styles.sectionTitle}>Laboratory Results</Text>
              <Text style={styles.optionalLabel}>Optional</Text>
            </View>
            <Text style={styles.expandText}>
              {labsExpanded ? 'Hide' : 'Add results'}
            </Text>
          </Pressable>

          <Text style={styles.sectionDescription}>
            Add laboratory tests performed for this patient. You can record
            numeric or text results and select the result status.
          </Text>

          {labsExpanded && (
            <>
              {labs.map((lab, index) => (
                <View key={lab.id} style={styles.labCard}>
                  <View style={styles.labCardHeader}>
                    <Text style={styles.labCardTitle}>
                      Laboratory Test {index + 1}
                    </Text>
                    <Pressable
                      onPress={() => removeLab(lab.id)}
                      hitSlop={8}
                    >
                      <Text style={styles.removeLabText}>Remove</Text>
                    </Pressable>
                  </View>

                  <Text style={styles.fieldLabel}>Test name</Text>
                  <TextInput
                    style={styles.textInput}
                    value={lab.testName}
                    onChangeText={value => updateLab(lab.id, 'testName', value)}
                    placeholder="e.g. Full Blood Count"
                    placeholderTextColor={colors.textLight}
                  />

                  <View style={styles.labResultRow}>
                    <View style={styles.labResultInputColumn}>
                      <Text style={styles.fieldLabel}>Result</Text>
                      <TextInput
                        style={styles.textInput}
                        value={lab.result}
                        onChangeText={value => updateLab(lab.id, 'result', value)}
                        placeholder="e.g. 13.5 or Normal"
                        placeholderTextColor={colors.textLight}
                      />
                    </View>

                    <View style={styles.labUnitColumn}>
                      <Text style={styles.fieldLabel}>Unit</Text>
                      <TextInput
                        style={styles.textInput}
                        value={lab.unit}
                        onChangeText={value => updateLab(lab.id, 'unit', value)}
                        placeholder="e.g. g/dL"
                        placeholderTextColor={colors.textLight}
                      />
                    </View>
                  </View>

                  <Text style={styles.fieldLabel}>Result status</Text>
                  <View style={styles.statusRow}>
                    {LAB_STATUSES.map(status => {
                      const selected = lab.status === status.value;

                      return (
                        <Pressable
                          key={status.value}
                          style={[
                            styles.statusOption,
                            selected && styles.statusOptionSelected,
                          ]}
                          onPress={() =>
                            updateLab(lab.id, 'status', status.value)
                          }
                        >
                          <Text
                            style={[
                              styles.statusOptionText,
                              selected && styles.statusOptionTextSelected,
                            ]}
                          >
                            {status.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Text style={styles.fieldLabel}>Result notes (optional)</Text>
                  <TextInput
                    style={[styles.textInput, styles.labNotesInput]}
                    value={lab.notes}
                    onChangeText={value => updateLab(lab.id, 'notes', value)}
                    placeholder="Additional interpretation or comments..."
                    placeholderTextColor={colors.textLight}
                    multiline
                    textAlignVertical="top"
                  />
                </View>
              ))}

              <Pressable style={styles.addLabButton} onPress={addLab}>
                <Text style={styles.addLabButtonText}>+ Add another test</Text>
              </Pressable>
            </>
          )}

          {!labsExpanded && (
            <Pressable style={styles.addLabButton} onPress={addLab}>
              <Text style={styles.addLabButtonText}>+ Add laboratory results</Text>
            </Pressable>
          )}
        </View>

        {/* Recording date and time */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recording Date & Time</Text>

          <View style={styles.dateTimeRow}>
            <Pressable
              style={styles.dateButton}
              onPress={() => {
                setShowTimePicker(false);
                setShowDatePicker(true);
              }}
            >
              <Text style={styles.dateLabel}>Date</Text>
              <Text style={styles.dateValue}>
                {recordedAt.toLocaleDateString('en-NG')}
              </Text>
            </Pressable>

            <Pressable
              style={styles.dateButton}
              onPress={() => {
                setShowDatePicker(false);
                setShowTimePicker(true);
              }}
            >
              <Text style={styles.dateLabel}>Time</Text>
              <Text style={styles.dateValue}>
                {recordedAt.toLocaleTimeString('en-NG', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </Pressable>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={recordedAt}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              maximumDate={new Date()}
              onChange={handleDateChange}
            />
          )}

          {showTimePicker && (
            <DateTimePicker
              value={recordedAt}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleTimeChange}
            />
          )}

          {Platform.OS === 'ios' && (showDatePicker || showTimePicker) && (
            <Pressable
              style={styles.doneButton}
              onPress={() => {
                setShowDatePicker(false);
                setShowTimePicker(false);
              }}
            >
              <Text style={styles.doneButtonText}>Done</Text>
            </Pressable>
          )}
        </View>

        {/* General clinical notes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Clinical Notes</Text>
          <TextInput
            style={styles.notesInput}
            value={notes}
            onChangeText={setNotes}
            placeholder="Add any relevant clinical notes..."
            placeholderTextColor={colors.textLight}
            multiline
            textAlignVertical="top"
          />
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            Vital signs will be saved together as one Observation. Each
            laboratory result will be saved as an individual Observation and
            linked to this clinical recording.
          </Text>
        </View>

        <Pressable
          style={[
            styles.saveButton,
            createObservation.isPending && styles.disabledButton,
          ]}
          onPress={handleSave}
          disabled={createObservation.isPending}
        >
          {createObservation.isPending ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.saveButtonText}>Save Clinical Recording</Text>
          )}
        </Pressable>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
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
  },
  backText: {
    color: colors.primary,
    fontWeight: '600',
    marginTop: spacing.md,
  },
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  patientIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  patientIconText: {
    color: colors.primary,
    fontSize: typography.sizes.lg,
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
  section: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.sizes.lg,
    fontWeight: '700',
  },
  sectionDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: 5,
    marginBottom: spacing.md,
    lineHeight: 19,
  },
  subsectionTitle: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  subsectionSpacing: {
    marginTop: spacing.lg,
  },
  helperText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginBottom: spacing.md,
  },
  measurementRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  measurementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  measurementColumn: {
    flex: 1,
    minWidth: '42%',
  },
  fieldLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  inputWithUnit: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
    minHeight: 48,
    paddingHorizontal: spacing.sm,
  },
  measurementInput: {
    flex: 1,
    color: colors.text,
    fontSize: typography.sizes.md,
    paddingVertical: spacing.sm,
    minWidth: 0,
  },
  unitText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginLeft: spacing.xs,
  },
  bmiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  bmiLabel: {
    color: colors.primaryDark,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },
  bmiDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: 4,
  },
  bmiValue: {
    color: colors.primary,
    fontSize: typography.sizes.xxl,
    fontWeight: '700',
  },
  labSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labSectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  optionalLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 20,
  },
  expandText: {
    color: colors.primary,
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },
  labCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  labCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  labCardTitle: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },
  removeLabText: {
    color: colors.danger,
    fontSize: typography.sizes.sm,
    fontWeight: '600',
  },
  textInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    minHeight: 46,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: typography.sizes.md,
    marginBottom: spacing.md,
  },
  labResultRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  labResultInputColumn: {
    flex: 1.2,
  },
  labUnitColumn: {
    flex: 0.8,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  statusOption: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  statusOptionSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  statusOptionText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: '600',
  },
  statusOptionTextSelected: {
    color: colors.primary,
  },
  labNotesInput: {
    minHeight: 75,
  },
  addLabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  addLabButtonText: {
    color: colors.primary,
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  dateButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.md,
  },
  dateLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
  },
  dateValue: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '600',
    marginTop: 4,
  },
  doneButton: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  doneButtonText: {
    color: colors.primary,
    fontWeight: '700',
  },
  notesInput: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: spacing.md,
    marginTop: spacing.md,
    color: colors.text,
    fontSize: typography.sizes.md,
  },
  infoCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  infoText: {
    color: colors.primaryDark,
    fontSize: typography.sizes.sm,
    lineHeight: 20,
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: colors.white,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },
  bottomSpacing: {
    height: spacing.xl,
  },
});
