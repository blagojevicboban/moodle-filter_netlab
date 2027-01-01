<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * NetLab interactive network simulator filter.
 *
 * @package    filter_netlab
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

namespace filter_netlab;

/**
 * Renders embedded NetLab topologies (data-netlab) into live interactive network simulators.
 *
 * @package    filter_netlab
 * @copyright  2026 Boban Blagojevic
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class text_filter extends \core_filters\text_filter {
    /** @var \WeakMap|null Pages where viewer::init has already been scheduled. */
    private static ?\WeakMap $initialised = null;

    /**
     * Load the NetLab viewer AMD module when text contains an interactive network topology.
     *
     * @param string $text
     * @param array $options
     * @return string
     */
    public function filter($text, array $options = []) {
        global $PAGE;
        if (!is_string($text) || strpos($text, 'data-netlab') === false) {
            return $text;
        }
        if (self::$initialised === null) {
            self::$initialised = new \WeakMap();
        }
        if (isset(self::$initialised[$PAGE])) {
            return $text;
        }
        self::$initialised[$PAGE] = true;
        // The class view and follow the teacher: students keep their copies, teachers see the class and broadcast.
        $context = $PAGE->context;
        $work = ['contextid' => $context->id, 'share' => false, 'view' => false, 'broadcast' => false, 'follow' => false];
        if (isloggedin() && !isguestuser() && $context->get_course_context(false)) {
            $work['share'] = has_capability('filter/netlab:sharework', $context);
            $work['view'] = has_capability('filter/netlab:viewclasswork', $context);
            $work['broadcast'] = has_capability('filter/netlab:broadcast', $context);
            $work['follow'] = !$work['broadcast'];
        }
        // The tutor character (local_labtutor, optional): null when the plugin is missing or off on this page.
        $tutor = class_exists('\\local_labtutor\\local\\tutor') ? \local_labtutor\local\tutor::config($context) : null;
        $PAGE->requires->js_call_amd('filter_netlab/viewer', 'init', [$work, $tutor]);
        return $text;
    }
}
