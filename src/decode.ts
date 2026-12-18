import type { FormDataInfo, FormDataTransform } from './types.ts';
import {
  compactArray,
  countArrayItems,
  getFieldValue,
  getPathObject,
  getValuePaths,
  isArrayIndex,
} from './utils/index.ts';

/**
 * Decodes the form data entries. Information that is lost during the transfer
 * via HTTP can be supplemented.
 *
 * @param formData The form data object.
 * @param info The form data info.
 * @param transform The value transformation.
 *
 * @returns The decoded form values.
 */
export function decode<
  TOutput extends Record<string, any> = Record<string, unknown>,
>(
  formData: FormData,
  info: FormDataInfo,
  transform?: FormDataTransform
): TOutput;

/**
 * Decodes the form data entries. Information that is lost during the transfer
 * via HTTP can be supplemented.
 *
 * @param formData The form data object.
 * @param transform The value transformation.
 *
 * @returns The decoded form values.
 */
export function decode<
  TOutput extends Record<string, any> = Record<string, unknown>,
>(formData: FormData, transform?: FormDataTransform): TOutput;

export function decode<
  TOutput extends Record<string, any> = Record<string, unknown>,
>(
  formData: FormData,
  arg2?: FormDataInfo | FormDataTransform,
  arg3?: FormDataTransform
): TOutput {
  // Get info and transform argument
  const [info, transform] =
    typeof arg2 === 'function' ? [undefined, arg2] : [arg2, arg3];

  // Normalize info arrays to dot notation
  if (info) {
    for (const key of [
      'arrays',
      'booleans',
      'dates',
      'files',
      'numbers',
    ] as const) {
      if (info[key]?.length) {
        info[key] = info[key]!.map((templateName) =>
          templateName.replace(/\[\$\]/g, '.$')
        );
      }
    }
  }

  // Create empty values object
  const values: any = {};

  // Create list of created arrays and counter of form entries
  const createdArrays: unknown[][] = [];
  let entryCount = 0;

  // Add each form entry to values
  for (const [path, input] of formData.entries()) {
    // Increase entry counter
    entryCount++;

    // Normalize path to dot notation
    const normlizedPath = path.replace(/\[(\d+)\]/g, '.$1');

    // Create template name and keys
    const templateName = normlizedPath
      .replace(/\.\d+\./g, '.$.')
      .replace(/\.\d+$/, '.$');

    // Split normalized path and template name
    const keys = normlizedPath.split('.');
    const templateKeys = templateName.split('.');

    // Add value of current field to values
    let current = values;
    for (let index = 0; index < keys.length; index++) {
      const key = keys[index];

      // Prevent prototype pollution by ignoring certain keys
      if (key === '__proto__' || key === 'prototype' || key === 'constructor') {
        break;
      }

      // Ignore keys of arrays that are not an index, such as "length"
      if (Array.isArray(current) && !isArrayIndex(key)) {
        break;
      }

      // If it is not last index, return array or object
      if (index < keys.length - 1) {
        // If array or object already exists, return it
        if (current[key]) {
          current = current[key];

          // Otherwise, check if value is an array
        } else {
          const isArray =
            index < keys.length - 2
              ? templateKeys[index + 1] === '$'
              : info?.arrays?.includes(templateKeys.slice(0, -1).join('.'));

          // Add and return empty array or object
          current = current[key] = isArray ? [] : {};

          // Remember array to compact it later if necessary
          if (isArray) {
            createdArrays.push(current);
          }
        }

        // Otherwise, if it is not an empty file, add value
      } else if (
        !info?.files?.includes(templateName) ||
        (input && (typeof input === 'string' || input.size))
      ) {
        // Get field value
        let output = getFieldValue(info, templateName, input);

        // Transform value if necessary
        if (transform) {
          output = transform({ path, input, output });
        }

        // If it is an non-indexed array, add value to array
        if (info?.arrays?.includes(templateName)) {
          if (current[key]) {
            current[key].push(output);
          } else {
            current[key] = [output];

            // Remember array, as an index in a later field can add to it
            createdArrays.push(current[key]);
          }

          // Otherwise, add value directly to key
        } else {
          current[key] = output;
        }
      }
    }
  }

  // Limit the total number of empty array slots to the number of form entries
  // by compacting arrays once that budget is used up. Otherwise, a single
  // field like "array[10000000]", or many fields with smaller indices, create
  // arrays with millions of empty slots that this function and any following
  // code would iterate.
  let allowedEmptySlots = entryCount;
  for (const array of createdArrays) {
    const emptySlots = array.length - countArrayItems(array);
    if (emptySlots > allowedEmptySlots) {
      compactArray(array);
    } else {
      allowedEmptySlots -= emptySlots;
    }
  }

  // Supplement empty arrays if necessary
  if (info?.arrays) {
    for (const templateName of info.arrays) {
      // Get every value path by template
      const paths = getValuePaths(templateName, values);

      // Add empty array to each value path
      for (const path of paths) {
        // Get value keys and last key
        const valueKeys = path.split('.');
        const lastKey = valueKeys[valueKeys.length - 1];

        // Get parent value of path
        const parent = getPathObject(
          valueKeys.slice(0, -1),
          templateName.split('.'),
          values
        );

        // Add empty array if necessary
        if (!parent[lastKey]) {
          parent[lastKey] = [];
        }
      }
    }
  }

  // Supplement "false" booleans if necessary
  if (info?.booleans) {
    for (const templateName of info.booleans) {
      // Get every value path by template
      const paths = getValuePaths(templateName, values);

      // Add "false" boolean to each value path
      for (const path of paths) {
        // Get value keys and last key
        const valueKeys = path.split('.');
        const lastKey = valueKeys[valueKeys.length - 1];

        // Get parent value of path
        const parent = getPathObject(
          valueKeys.slice(0, -1),
          templateName.split('.'),
          values
        );

        // Add "false" boolean if necessary
        if (parent[lastKey] !== true) {
          parent[lastKey] = false;
        }
      }
    }
  }

  // Return values object
  return values;
}
